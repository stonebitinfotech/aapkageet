import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/http.js';
import { resolvePath, siteData, injectHtml, sitemap, customCode, injectCustomCode } from '../services/site.js';
import { getSettings } from '../models/Setting.js';
import { rememberSource } from '../services/attribution.js';
import { injectTracker } from '../services/visits.js';

/*
 * Production: serves the website's pages with their database content
 * (changed sections, SEO tags, logo/favicon, prices) injected into the HTML.
 */
const router = Router();
const cache = new Map();

/* dist file for a page id (built by `npm run build` in the project root) */
function fileFor(pageId) {
  const routes = JSON.parse(fs.readFileSync(path.join(env.projectRoot, 'src', 'routes.json'), 'utf8'));
  const special = { 'not-found': '404.html', admin: 'admin/index.html', 'product-view': 'product-view/index.html', 'news-list': 'blogs/news/index.html', 'news-article': 'news-article/index.html', 'thank-you': 'pages/thank-you/index.html' };
  if (special[pageId]) return special[pageId];
  const route = routes.find((r) => r.id === pageId);
  return route.path === '/' ? 'index.html' : `${route.path.slice(1)}/index.html`;
}

/* Built pages are kept in memory and re-read when the file changes (after `npm run build`, no restart needed). */
function readPage(pageId) {
  const file = path.join(env.siteDist, fileFor(pageId));
  const mtime = fs.statSync(file).mtimeMs;
  const hit = cache.get(pageId);
  if (hit && hit.mtime === mtime) return hit.html;
  const html = fs.readFileSync(file, 'utf8');
  cache.set(pageId, { html, mtime });
  return html;
}

router.get('/robots.txt', asyncHandler(async (_req, res) => {
  const { seo } = await getSettings();
  res.type('text/plain').send(seo.robotsIndex
    ? `User-agent: *\nDisallow: /admin\nDisallow: /cart\nDisallow: /checkout\nDisallow: /api/\nSitemap: ${env.siteUrl}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n');
}));

router.get('/sitemap.xml', asyncHandler(async (_req, res) => res.type('application/xml').send(await sitemap())));

router.get(/.*/, asyncHandler(async (req, res, next) => {
  if (!req.accepts('html') || /^\/(api|uploads|assets|bundle)\//.test(req.path) || path.extname(req.path)) return next();
  rememberSource(req, res); // ad click (utm_*, fbclid…) → cookie, copied onto the order later
  const resolved = await resolvePath(req.originalUrl, req.query);
  if (resolved.redirect) {
    // keep the query (fbclid, utm_*, gclid…): ad clicks that land on an old address must still be attributed
    const query = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
    return res.redirect(301, resolved.redirect.includes('?') || !query ? resolved.redirect : resolved.redirect + query);
  }
  const html = readPage(resolved.pageId);
  res.status(resolved.status || 200).set('Cache-Control', 'no-cache').type('html');
  if (resolved.pageId === 'admin') return res.send(html); // custom code never runs in the admin panel
  const code = await customCode();
  if (resolved.plain) return res.send(injectTracker(injectCustomCode(html, code)));
  res.send(injectTracker(injectCustomCode(injectHtml(html, await siteData(resolved)), code)));
}));

export default router;
