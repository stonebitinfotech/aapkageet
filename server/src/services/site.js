import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.js';
import { Page } from '../models/Page.js';
import { Product } from '../models/Product.js';
import { News } from '../models/News.js';
import { getSettings } from '../models/Setting.js';

/*
 * Which page answers a URL, and the data the website needs on that page.
 * Used by Express in production (HTML injection) and by `/api/site/bootstrap` (Vite dev server).
 */

const routesFile = path.join(env.projectRoot, 'src', 'routes.json');
const routes = fs.existsSync(routesFile) ? JSON.parse(fs.readFileSync(routesFile, 'utf8')) : [];
const byPath = new Map(routes.map((r) => [r.path, r]));
const byId = new Map(routes.map((r) => [r.id, r]));

/* Pages that were removed from the site: their old addresses (and anything below them) go to the home page. */
const REMOVED = ['/collections', '/pages/contact'];
const isRemoved = (p) => REMOVED.some((r) => p === r || p.startsWith(`${r}/`));

/* A product's address. A designed product page can live somewhere else (the song page is the home page "/"). */
export function productUrl(product) {
  const route = product.pageId && byId.get(product.pageId);
  return route && !route.path.startsWith('/products/') ? route.path : `/products/${encodeURIComponent(product.slug)}`;
}

const clean = (p) => {
  let s = p.split('?')[0];
  try { s = decodeURIComponent(s); } catch { /* keep */ }
  return s.length > 1 ? s.replace(/\/+$/, '') : s;
};

/* → { pageId, status, redirect?, product?, article?, newsPage? } */
export async function resolvePath(rawPath, query = {}) {
  const p = clean(rawPath);

  if (p.startsWith('/products/')) {
    const slug = p.slice(10).toLowerCase();
    let product = await Product.findOne({ $or: [{ slug }, { oldSlugs: slug }] }).lean();
    // the original product address of a designed page whose slug was changed later
    if (!product && byPath.has(p)) product = await Product.findOne({ pageId: byPath.get(p).id }).lean();
    if (!product) return { pageId: 'not-found', status: 404 };
    if (product.status !== 'active') return { redirect: '/' }; // taken off the site: old links go to the home page
    const url = productUrl(product);
    if (product.slug !== slug || !url.startsWith('/products/')) return { redirect: url };
    return { pageId: product.pageId || 'product-view', status: 200, product };
  }

  if (isRemoved(p)) return { redirect: '/' };

  if (p === '/blogs/news') {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const where = { status: 'published', publishedAt: { $lte: new Date() } };
    const [items, total] = await Promise.all([
      News.find(where).select('title slug excerpt coverImage publishedAt author').sort({ publishedAt: -1 }).skip((page - 1) * 12).limit(12).lean(),
      News.countDocuments(where),
    ]);
    return { pageId: 'news-list', status: 200, newsPage: { items, total, page, pages: Math.max(1, Math.ceil(total / 12)) } };
  }

  if (p.startsWith('/blogs/news/')) {
    const slug = p.slice(12).toLowerCase();
    const article = await News.findOne({ $or: [{ slug }, { oldSlugs: slug }], status: 'published', publishedAt: { $lte: new Date() } }).lean();
    if (!article) return { pageId: 'not-found', status: 404 };
    if (article.slug !== slug) return { redirect: `/blogs/news/${article.slug}` };
    return { pageId: 'news-article', status: 200, article };
  }

  if (p === '/pages/thank-you') return { pageId: 'thank-you', status: 200 };
  if (p === '/admin' || p.startsWith('/admin/')) return { pageId: 'admin', status: 200, plain: true };

  const route = byPath.get(p);
  if (route?.product) {
    // a product page used at another address (the home page): load its product like /products/<slug> does
    const product = await Product.findOne({ pageId: route.id, status: 'active' }).lean();
    return { pageId: route.id, status: 200, product: product || undefined };
  }
  if (route) return { pageId: route.id, status: 200, plain: route.id === 'checkout' };
  return { pageId: 'not-found', status: 404 };
}

/* Product data in the storefront's catalogue format (cart, search, checkout). */
function toCatalog(products) {
  return products.map((p) => ({
    id: p.legacyId || String(p._id),
    handle: p.slug,
    title: p.title,
    url: productUrl(p),
    vendor: p.vendor || '',
    type: p.type || '',
    tags: p.tags || [],
    description: (p.shortDescription || '').slice(0, 300),
    createdAt: p.createdAt,
    variant: {
      id: p.variantId || String(p._id),
      price: p.price,
      compareAtPrice: p.compareAtPrice || null,
      available: p.available && (p.stock == null || p.stock > 0),
      sku: p.sku || null,
      requiresShipping: false,
      taxable: false,
    },
    image: p.images?.[0]?.url ? { width: 1, height: 1, aspect: 1, src: p.images[0].url, w150: p.images[0].url, w300: p.images[0].url } : null,
  }));
}

/* Everything the page needs: changed sections, branding, catalogue, and the product / article shown. */
export async function siteData(resolved) {
  const [settings, page, products] = await Promise.all([
    getSettings(),
    resolved.pageId ? Page.findOne({ pageId: resolved.pageId }).lean() : null,
    Product.find({ status: 'active' }).sort({ createdAt: 1 }).lean(),
  ]);

  const sections = {};
  for (const s of page?.sections || []) {
    if (s.edited || s.markup !== s.originalMarkup || !s.visible) {
      sections[s.key] = { markup: s.markup, styles: s.styles.map(({ file, css }) => ({ file, css })), scripts: s.scripts.map(({ file, js }) => ({ file, js })), visible: s.visible };
    }
  }

  const { general, branding, social, payments } = settings;
  return {
    pageId: resolved.pageId,
    sections,
    settings: { general, branding, social, paymentsEnabled: Boolean(payments.enabled) },
    catalog: toCatalog(products),
    product: resolved.product ? { ...resolved.product, oldSlugs: undefined } : undefined,
    article: resolved.article,
    newsPage: resolved.newsPage,
    meta: metaFor(resolved, page, settings),
  };
}

function metaFor(resolved, page, settings) {
  const { seo, general } = settings;
  const suffix = seo.titleSuffix || '';
  const item = resolved.product || resolved.article;
  let title = page?.metaTitle;
  let description = page?.metaDescription;
  let image = page?.ogImage;
  let canonical;
  if (item) {
    title = item.metaTitle || (resolved.product?.pageId ? title : `${item.title}${suffix}`);
    description = item.metaDescription || item.shortDescription || item.excerpt || description;
    image = item.images?.[0]?.url || item.coverImage || image;
    canonical = resolved.product ? productUrl(item) : `/blogs/news/${item.slug}`;
  }
  if (resolved.newsPage) title = `News${suffix}`;
  if (resolved.pageId === 'thank-you') title = `Thank you for your order${suffix}`;
  return {
    title: title || seo.defaultTitle || general.siteName,
    description: description || seo.defaultDescription || '',
    image: image || seo.ogImage || '',
    canonical,
    favicon: settings.branding.favicon || '',
    noindex: !seo.robotsIndex,
  };
}

/* ---------- HTML injection ---------- */

const attr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const abs = (url) => (!url ? '' : /^https?:/.test(url) ? url : `${env.siteUrl}${url}`);

function setMeta(html, pattern, tag) {
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `    ${tag}\n  </head>`);
}

export function injectHtml(html, data) {
  const m = data.meta;
  const json = JSON.stringify(data).replace(/[<\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  let out = html.replace(/<head>/, `<head>\n    <script>window.__SITE_DATA__=${json}</script>`);
  if (m.title) {
    out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${attr(m.title)}</title>`);
    out = setMeta(out, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${attr(m.title)}">`);
    out = setMeta(out, /<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${attr(m.title)}">`);
  }
  if (m.description) {
    out = setMeta(out, /<meta name="description"[^>]*>/, `<meta name="description" content="${attr(m.description)}">`);
    out = setMeta(out, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${attr(m.description)}">`);
    out = setMeta(out, /<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${attr(m.description)}">`);
  }
  if (m.image) {
    out = setMeta(out, /<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${attr(abs(m.image))}">`);
    out = out.replace(/<meta property="og:image:secure_url"[^>]*>/, `<meta property="og:image:secure_url" content="${attr(abs(m.image))}">`);
  }
  if (m.canonical) out = setMeta(out, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${attr(abs(m.canonical))}">`);
  if (m.favicon) out = out.replace('</head>', `    <link rel="icon" href="${attr(m.favicon)}">\n  </head>`);
  if (m.noindex) out = out.replace('</head>', '    <meta name="robots" content="noindex">\n  </head>');
  return out;
}

/*
 * Custom code from Admin → Settings → Custom code: added to the end of <head>, right after the
 * opening <body> tag and just before </body>. Function replacers keep `$` in the code as typed.
 */
export async function customCode() {
  const { scripts } = await getSettings();
  return { head: scripts?.head || '', bodyStart: scripts?.bodyStart || '', footer: scripts?.footer || '' };
}

/* A field that repeats code already in an earlier field is skipped: the same Meta Pixel / GA snippet pasted
 * in Header, Body and Footer would otherwise run (and count every PageView) two or three times. */
const sameCode = (a, b) => Boolean(a?.trim()) && a.replace(/\s+/g, '') === String(b ?? '').replace(/\s+/g, '');

export function injectCustomCode(html, code) {
  if (!code) return html;
  let out = html;
  const head = code.head;
  const bodyStart = sameCode(code.bodyStart, head) ? '' : code.bodyStart;
  const footer = sameCode(code.footer, head) || sameCode(code.footer, code.bodyStart) ? '' : code.footer;
  if (head?.trim()) {
    const i = out.indexOf('</head>');
    if (i !== -1) out = `${out.slice(0, i)}<!-- custom head code -->\n${head}\n${out.slice(i)}`;
  }
  if (bodyStart?.trim()) {
    const from = Math.max(0, out.indexOf('</head>'));
    const m = /<body\b[^>]*>/i.exec(out.slice(from));
    if (m) {
      const end = from + m.index + m[0].length;
      out = `${out.slice(0, end)}\n<!-- custom body code -->\n${bodyStart}\n${out.slice(end)}`;
    }
  }
  if (footer?.trim()) {
    const i = out.lastIndexOf('</body>');
    if (i !== -1) out = `${out.slice(0, i)}<!-- custom footer code -->\n${footer}\n${out.slice(i)}`;
  }
  return out;
}

/* sitemap.xml */
export async function sitemap() {
  const [products, news] = await Promise.all([
    Product.find({ status: 'active' }).select('slug pageId updatedAt').lean(),
    News.find({ status: 'published', publishedAt: { $lte: new Date() } }).select('slug updatedAt').lean(),
  ]);
  const urls = [
    ...routes.filter((r) => !['not-found', 'checkout', 'cart', 'search'].includes(r.id) && !r.path.startsWith('/products/')).map((r) => ({ loc: r.path })),
    // products shown on another page (the home page) are already listed through their route
    ...products.filter((p) => productUrl(p).startsWith('/products/')).map((p) => ({ loc: productUrl(p), lastmod: p.updatedAt })),
    { loc: '/blogs/news' },
    ...news.map((n) => ({ loc: `/blogs/news/${n.slug}`, lastmod: n.updatedAt })),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${attr(abs(u.loc))}</loc>${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
}
