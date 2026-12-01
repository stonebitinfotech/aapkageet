/*
 * Imports the current website into MongoDB (safe to run again: existing pages/products are kept
 * unless you pass --force).
 *   npm run seed            first import
 *   npm run seed -- --force replace pages & products with the files from the site again
 */
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { connectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { Page } from '../models/Page.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { getSettings } from '../models/Setting.js';
import { slugify } from '../utils/slug.js';

const force = process.argv.includes('--force');
const SRC = path.join(env.projectRoot, 'src');
const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const exists = (...p) => fs.existsSync(path.join(...p));
const decode = (s) => s.replace(/&ndash;/g, '–').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

const NAMES = { 'shell-top': 'Product layout (top)', 'shell-bottom': 'Product layout (bottom)' };
const prettify = (folder) => NAMES[folder.replace(/^\d+-/, '')] || folder.replace(/^\d+-/, '').replace(/^(sg|so)[-_ ]/i, '').replace(/[-_]+/g, ' ')
  .replace(/\b(custom liquid|liquid)\b\s*\w*$/i, 'Custom section')
  .replace(/\s(?=[a-z0-9]*\d)[a-z0-9]{6}$/i, '')        // random theme ids like "xmk4ec"
  .replace(/^./, (c) => c.toUpperCase());

/* "Hero — Watch them cry happy tears…": folder name + the section's first heading, so admins know which part it is */
function sectionName(folder, markup) {
  const heading = markup.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i)?.[1];
  const text = heading && decode(heading.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#\d+;/g, ' ')).slice(0, 48);
  return text ? `${prettify(folder)} — ${text}${text.length >= 48 ? '…' : ''}` : prettify(folder);
}

function readSection(dir) {
  const files = (sub, ext) => (exists(dir, sub) ? fs.readdirSync(path.join(dir, sub)).filter((f) => f.endsWith(ext)).sort() : []);
  const markup = read(dir, 'markup.html');
  const styles = files('styles', '.css').map((file) => ({ file, css: read(dir, 'styles', file) }));
  const scripts = files('scripts', '.js').map((file) => ({ file, js: read(dir, 'scripts', file) }));
  return {
    name: sectionName(path.basename(dir), markup),
    markup,
    originalMarkup: markup,
    styles,
    scripts,
    originalStyles: styles,
    originalScripts: scripts,
    edited: false,
  };
}

const catalog = JSON.parse(read(SRC, 'storefront', 'data', 'catalog.json')).products;
const TYPES = { home: 'home', cart: 'cart', search: 'search', 'not-found': 'system' };

function pageInfo(route) {
  if (route.id.startsWith('product-')) {
    const handle = route.product || route.path.replace('/products/', '');
    const p = catalog.find((c) => c.handle === handle);
    return { title: p ? p.title : prettify(route.id), type: 'product' };
  }
  if (route.id.startsWith('collections')) return { title: route.id === 'collections' ? 'Collections' : `Collection: ${route.path.split('/').pop()}`, type: 'collection' };
  if (route.id.startsWith('page-')) return { title: prettify(route.id.slice(5)), type: 'page' };
  return { title: prettify(route.id) || 'Home', type: TYPES[route.id] || 'page' };
}

function sectionsOf(pageId) {
  const dir = path.join(SRC, 'pages', pageId, 'sections');
  if (!exists(dir)) return [];
  const out = [];
  for (const folder of fs.readdirSync(dir).sort()) {
    if (folder === 'main' && exists(dir, folder) && !exists(dir, folder, 'markup.html')) {
      // the song page: its main section is made of content blocks
      for (const block of fs.readdirSync(path.join(dir, 'main')).sort()) {
        out.push({ key: `main/${block}`, name: prettify(block), ...readSection(path.join(dir, 'main', block)) });
      }
    } else {
      out.push({ key: folder, name: prettify(folder), ...readSection(path.join(dir, folder)) });
    }
  }
  for (const shared of ['site-footer', 'theme-footer']) {
    out.push({ key: shared, name: prettify(shared), shared: true, ...readSection(path.join(SRC, 'sections', shared)) });
  }
  return out.map((s, i) => ({ ...s, order: i }));
}

/*
 * Existing pages: refresh each section's original scripts/styles from the site files (after a code update),
 * so "reset to original" uses the new code. Sections changed in the admin keep their current code.
 */
async function syncCode(page) {
  const files = new Map(sectionsOf(page.pageId).map((s) => [s.key, s]));
  let changed = 0;
  for (const section of page.sections) {
    const file = files.get(section.key);
    if (!file) continue;
    const key = (list, f) => JSON.stringify((list || []).map((x) => [x.file, x[f]]));
    const same = section.originalMarkup === file.markup
      && key(section.originalScripts, 'js') === key(file.scripts, 'js') && key(section.originalStyles, 'css') === key(file.styles, 'css');
    if (same) continue;
    // text/image/video field edits change only the markup (they don't set `edited`): keep those too
    const untouched = !section.edited && section.markup === section.originalMarkup;
    section.originalMarkup = file.markup;
    section.originalScripts = file.scripts;
    section.originalStyles = file.styles;
    if (untouched) { section.markup = file.markup; section.scripts = file.scripts; section.styles = file.styles; }
    else console.log(`  kept admin edits of section "${section.key}" on ${page.path} (new code not applied; Reset the section in the admin panel to take it)`);
    changed++;
  }
  // sections added to the site files since the first import (e.g. a new block on the song page)
  const known = new Set(page.sections.map((s) => s.key));
  const added = [...files.values()].filter((s) => !known.has(s.key));
  if (added.length) {
    page.sections.push(...added);
    const order = new Map([...files.keys()].map((key, i) => [key, i]));
    page.sections.forEach((s) => { if (order.has(s.key)) s.order = order.get(s.key); });
    page.sections.sort((a, b) => a.order - b.order);
    added.forEach((s) => console.log(`  added section "${s.key}" on ${page.path}`));
  }
  if (changed || added.length) { await page.save(); console.log('updated code of', changed, 'section(s) on', page.path); }
}

async function seedPages() {
  const routes = JSON.parse(read(SRC, 'routes.json')).filter((r) => r.id !== 'checkout');
  for (const route of routes) {
    const existing = !force && (await Page.findOne({ pageId: route.id }));
    if (existing) {
      if (existing.path !== route.path) {
        console.log('page address changed:', existing.path, '→', route.path);
        existing.path = route.path;
        await existing.save();
      }
      await syncCode(existing);
      continue;
    }
    const head = read(SRC, 'pages', route.id, 'head.html');
    const title = head.match(/<title>([\s\S]*?)<\/title>/)?.[1];
    const description = head.match(/<meta name="description" content="([^"]*)"/)?.[1];
    await Page.findOneAndUpdate(
      { pageId: route.id },
      { pageId: route.id, path: route.path, ...pageInfo(route), metaTitle: title && decode(title), metaDescription: description && decode(description), sections: sectionsOf(route.id) },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
    console.log('page', route.path);
  }
}

async function seedProducts() {
  for (const p of catalog) {
    if (!force && (await Product.exists({ legacyId: String(p.id) }))) continue;
    const route = JSON.parse(read(SRC, 'routes.json')).find((r) => r.path === `/products/${p.handle}` || r.product === p.handle);
    await Product.findOneAndUpdate(
      { legacyId: String(p.id) },
      {
        legacyId: String(p.id),
        title: p.title,
        slug: p.handle.toLowerCase(),             // keep the original address
        description: p.description,
        price: p.variant.price,
        compareAtPrice: p.variant.compareAtPrice || undefined,
        sku: p.variant.sku || undefined,
        variantId: String(p.variant.id),
        available: p.variant.available,
        images: p.image ? [{ url: p.image.w300, alt: p.title }] : [],
        tags: p.tags,
        type: p.type,
        vendor: p.vendor,
        pageId: route?.id,
        status: 'active',
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
    console.log('product', p.title);
  }
}

/* Product addresses that were changed after launch: old slug → new slug.
 * The old address stays in oldSlugs, so old links and search results 301-redirect to the new one. */
const RENAMED = {
  'personalised-song-aapki-kahani-aapka-geet-❤️': 'personalised-song-aapki-kahani-aapka-geet',
};

async function renameSlugs() {
  for (const [from, to] of Object.entries(RENAMED)) {
    const product = await Product.findOne({ slug: from });
    if (product) {
      product.slug = to;
      product.oldSlugs = [...new Set([...(product.oldSlugs || []), from])];
      await product.save();
      console.log('product address renamed:', from, '→', to);
    }
    const page = await Page.findOneAndUpdate({ path: `/products/${from}` }, { path: `/products/${to}` });
    if (page) console.log('page address renamed:', `/products/${from}`, '→', `/products/${to}`);
  }
}

/* Pages taken off the site (their addresses redirect to the home page). */
const REMOVED_PAGES = ['home', 'collections-all', 'collections', 'collections-frontpage', 'page-contact'];

/* Products taken off the site (by original id). They are archived, not deleted, so old orders keep their product. */
const REMOVED_PRODUCTS = ['8113295556708', '8113297686628', '8113297752164', '8113297817700', '8285657923684'];

async function removePages() {
  const routeIds = new Set(JSON.parse(read(SRC, 'routes.json')).map((r) => r.id));
  const gone = [...REMOVED_PAGES, ...(await Page.distinct('pageId', { pageId: /^product-/ })).filter((id) => !routeIds.has(id))];
  const { deletedCount } = await Page.deleteMany({ pageId: { $in: gone } });
  if (deletedCount) console.log('removed', deletedCount, 'page(s)');
  const { modifiedCount } = await Product.updateMany({ legacyId: { $in: REMOVED_PRODUCTS }, status: { $ne: 'archived' } }, { status: 'archived', pageId: null });
  if (modifiedCount) console.log('archived', modifiedCount, 'product(s)');
}

/* Price changes made in the site files (paise). Only applied while the product still has the old price,
 * so a price set later in the admin panel is never overwritten. */
const PRICE_CHANGES = [{ legacyId: '8567424680036', pageId: 'product-personalised-song', from: 59900, to: 29900 }];

async function updatePrices() {
  for (const { legacyId, pageId, from, to } of PRICE_CHANGES) {
    const { modifiedCount } = await Product.updateOne({ legacyId, price: from }, { price: to });
    if (modifiedCount) console.log(`price changed: ₹${from / 100} → ₹${to / 100} (${legacyId})`);
    // the page's SEO title / description mention the price too
    const page = await Page.findOne({ pageId });
    const oldText = `₹${from / 100}`;
    let changed = false;
    for (const field of ['metaTitle', 'metaDescription']) {
      if (page?.[field]?.includes(oldText)) { page[field] = page[field].replaceAll(oldText, `₹${to / 100}`); changed = true; }
    }
    if (changed) { await page.save(); console.log('price updated in SEO text of', page.path); }
  }
}

/* The AapkaGeet logo set. Fields still holding an older built-in logo (or nothing) get these;
 * logos uploaded in Admin → Settings are kept. */
const BRANDING = {
  'branding.logo': '/assets/images/aapkageet_logo-w600.png',
  'branding.logoDark': '/assets/images/aapkageet_logo_light-w600.png',
  'branding.checkoutLogo': '/assets/images/aapkageet_logo-w600.png',
  'branding.favicon': '/assets/images/aapkageet_favicon-32.png',
  'seo.ogImage': '/assets/images/aapkageet_og-w1200-h628.png',
};
const OLD_BUILT_IN_LOGO = /\/assets\/images\/(logo_HEADER_light_for_dark_2|so_checkout_strip|Aapkageet_logo)/;

async function seedSettings() {
  const s = await getSettings();
  const created = !s.branding.logo;
  if (created) {
    s.social.instagram = 'https://www.instagram.com/Aapkageet.music/';
    s.social.youtube = 'https://www.youtube.com/@Aapkageetmusic';
  }
  const updated = [];
  // number behind the floating WhatsApp button (with country code); an existing number is kept
  if (!s.general.whatsapp) { s.general.whatsapp = '918829924700'; updated.push('general.whatsapp'); }
  for (const [field, value] of Object.entries(BRANDING)) {
    const current = s.get(field);
    if (!current || OLD_BUILT_IN_LOGO.test(current)) { s.set(field, value); updated.push(field); }
  }
  if (created || updated.length) {
    await s.save();
    console.log(created ? 'settings created' : `settings updated: ${updated.join(', ')}`);
  }
}

async function seedAdmin() {
  if (await User.exists({ role: 'admin' })) return;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.startsWith('change-me')) {
    console.log('No admin yet: set ADMIN_EMAIL and ADMIN_PASSWORD in .env and run `npm run create-admin`');
    return;
  }
  await User.create({ name: 'Admin', email, password, role: 'admin' });
  console.log('admin created:', email);
}

await connectDb();
await renameSlugs();
await removePages();
await updatePrices();
await seedPages();
await seedProducts();
await seedSettings();
await seedAdmin();
await mongoose.disconnect();
console.log('done');
