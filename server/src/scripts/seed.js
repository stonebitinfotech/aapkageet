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
    const handle = route.path.replace('/products/', '');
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
    const same = key(section.originalScripts, 'js') === key(file.scripts, 'js') && key(section.originalStyles, 'css') === key(file.styles, 'css');
    if (same) continue;
    section.originalScripts = file.scripts;
    section.originalStyles = file.styles;
    if (!section.edited) { section.scripts = file.scripts; section.styles = file.styles; }
    changed++;
  }
  if (changed) { await page.save(); console.log('updated code of', changed, 'section(s) on', page.path); }
}

async function seedPages() {
  const routes = JSON.parse(read(SRC, 'routes.json')).filter((r) => r.id !== 'checkout');
  for (const route of routes) {
    const existing = !force && (await Page.findOne({ pageId: route.id }));
    if (existing) { await syncCode(existing); continue; }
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
    const route = JSON.parse(read(SRC, 'routes.json')).find((r) => r.path === `/products/${p.handle}`);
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

async function seedSettings() {
  const s = await getSettings();
  if (!s.branding.logo) {
    s.branding.logo = '/assets/images/logo_HEADER_light_for_dark_2-w260.png';
    s.branding.checkoutLogo = '/assets/images/so_checkout_strip_x320.png';
    s.seo.ogImage = '/assets/images/logo_HEADER_light_for_dark_2-w1200-h628.png';
    s.social.instagram = 'https://www.instagram.com/songaro.music/';
    s.social.youtube = 'https://www.youtube.com/@Songaromusic';
    await s.save();
    console.log('settings created');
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
await seedPages();
await seedProducts();
await seedSettings();
await seedAdmin();
await mongoose.disconnect();
console.log('done');
