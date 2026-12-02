import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * The site has one HTML page per URL, like the original store (good for SEO: every page
 * has its own title, description and product data in <head>).
 *
 *   src/routes.json              URL → page id
 *   src/pages/<id>/head.html     that page's <head> content
 *   src/pages/<id>/scripts.html  the theme / order-form scripts that page loads, in order
 *   src/pages/<id>/entry.jsx     the React entry for that page
 *   index.html                   the shared HTML template
 *
 * In `npm run dev` the plugin below serves each URL; in `npm run build` it writes
 * dist/<url>/index.html for every page.
 */

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
// Pages that are not copies of the original store (React pages fed by the backend)
const EXTRA = [
  { path: '/admin', id: 'admin', bodyAttrs: '', prefix: true, file: 'admin/index.html' },
  { path: '/blogs/news', id: 'news-list', bodyAttrs: '', file: 'blogs/news/index.html' },
  { path: '/blogs/news/', id: 'news-article', bodyAttrs: '', prefix: true, file: 'news-article/index.html' },
  { path: '/pages/thank-you', id: 'thank-you', bodyAttrs: '', file: 'pages/thank-you/index.html' },
  { path: '/__product', id: 'product-view', bodyAttrs: '', file: 'product-view/index.html' },
];
const routes = [...JSON.parse(read('src/routes.json')), ...EXTRA];
const byId = (id) => routes.find((r) => r.id === id);
const NOT_FOUND = byId('not-found');
// backend address for npm run dev / preview (same port as PORT in server/.env)
const API = process.env.API_URL || 'http://localhost:5107';

function cleanPath(urlPath) {
  let p = urlPath.split('?')[0];
  try { p = decodeURIComponent(p); } catch { /* keep as is */ }
  return p.length > 1 ? p.replace(/\/+$/, '').replace(/\/index\.html$/, '') : p;
}

/* Static routing (used when the backend is not running) */
function findRoute(urlPath) {
  const p = cleanPath(urlPath);
  return routes.find((r) => r.path === p) || EXTRA.find((r) => r.prefix && (p === r.path.replace(/\/$/, '') || p.startsWith(r.path.endsWith('/') ? r.path : `${r.path}/`)));
}

/* Ask the backend which page answers this address and with which data (same as production). */
async function resolve(url) {
  try {
    const res = await fetch(`${API}/api/site/bootstrap?path=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(2500) });
    if (res.ok) {
      const r = await res.json();
      if (r.redirect) return { redirect: r.redirect };
      return { route: byId(r.pageId) || NOT_FOUND, status: r.status || 200, data: r.data, code: r.code };
    }
  } catch { /* backend not running: plain static site */ }
  const route = findRoute(url) || NOT_FOUND;
  return { route, status: route === NOT_FOUND ? 404 : 200 };
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function inject(html, data) {
  if (!data) return html;
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  let out = html.replace('<head>', `<head>
    <script>window.__SITE_DATA__=${json}</script>`);
  if (data.meta?.title) out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(data.meta.title)}</title>`);
  if (data.meta?.favicon) out = out.replace('</head>', `<link rel="icon" href="${esc(data.meta.favicon)}"></head>`);
  return out;
}

/* Custom code from Admin → Settings → Custom code (same as server/src/services/site.js injectCustomCode). */
const sameCode = (a, b) => Boolean(a?.trim()) && a.replace(/\s+/g, '') === String(b ?? '').replace(/\s+/g, '');
function injectCode(html, input) {
  if (!input) return html;
  // a field repeating an earlier one is skipped (same rule as the server)
  const code = {
    head: input.head,
    bodyStart: sameCode(input.bodyStart, input.head) ? '' : input.bodyStart,
    footer: sameCode(input.footer, input.head) || sameCode(input.footer, input.bodyStart) ? '' : input.footer,
  };
  let out = html;
  if (code.head?.trim()) {
    const i = out.indexOf('</head>');
    if (i !== -1) out = `${out.slice(0, i)}<!-- custom head code -->
${code.head}
${out.slice(i)}`;
  }
  if (code.bodyStart?.trim()) {
    const from = Math.max(0, out.indexOf('</head>'));
    const m = /<body[^>]*>/i.exec(out.slice(from));
    if (m) {
      const end = from + m.index + m[0].length;
      out = `${out.slice(0, end)}
<!-- custom body code -->
${code.bodyStart}
${out.slice(end)}`;
    }
  }
  if (code.footer?.trim()) {
    const i = out.lastIndexOf('</body>');
    if (i !== -1) out = `${out.slice(0, i)}<!-- custom footer code -->
${code.footer}
${out.slice(i)}`;
  }
  return out;
}

function pageHtml(route, entryTag, extraHead = '') {
  const dir = `src/pages/${route.id}`;
  return read('index.html')
    .replace('<!--page-head-->', read(`${dir}/head.html`) + extraHead)
    .replace('%BODY_ATTRS%', route.bodyAttrs ? ` ${route.bodyAttrs}` : '')
    .replace('<!--page-scripts-->', read(`${dir}/scripts.html`).replace('<!--entry-->', entryTag));
}

/*
 * Inline <script type="module"> blocks in the page heads are plain browser code that imports
 * theme files from /public (e.g. /assets/js/standard-events.js). The build copies them as-is,
 * but in dev Vite would treat them as source and refuse those imports, so we hide them from
 * transformIndexHtml and put them back afterwards.
 */
function hideInlineModules(html) {
  const saved = [];
  const hidden = html.replace(/<script type="module">[\s\S]*?<\/script>/g,
    (block) => `<!--inline-module-${saved.push(block) - 1}-->`);
  return { html: hidden, restore: (out) => out.replace(/<!--inline-module-(\d+)-->/g, (_, i) => saved[i]) };
}

const outputFile = (route) => route.file || (route.id === 'not-found' ? '404.html'
  : route.path === '/' ? 'index.html' : `${route.path.slice(1)}/index.html`);

function send(res, status, html) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(html);
}

function sitePages() {
  return {
    name: 'site-pages',

    config(_, { command }) {
      if (command !== 'build') return;
      return {
        build: {
          rolldownOptions: {
            input: Object.fromEntries(routes.map((r) => [r.id, path.join(ROOT, `src/pages/${r.id}/entry.jsx`)])),
          },
        },
      };
    },

    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'GET' || !(req.headers.accept || '').includes('text/html')) return next();
        const r = await resolve(req.url);
        if (r.redirect) { res.writeHead(301, { Location: r.redirect }); return res.end(); }
        const entry = `<script type="module" src="/src/pages/${r.route.id}/entry.jsx"></script>`;
        const page = hideInlineModules(pageHtml(r.route, entry));
        send(res, r.status, injectCode(inject(page.restore(await server.transformIndexHtml(req.url, page.html)), r.data), r.code));
      });
    },

    configurePreviewServer(server) {
      const dist = path.join(ROOT, 'dist');
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'GET' || !(req.headers.accept || '').includes('text/html')) return next();
        const r = await resolve(req.url);
        if (r.redirect) { res.writeHead(301, { Location: r.redirect }); return res.end(); }
        send(res, r.status, injectCode(inject(fs.readFileSync(path.join(dist, outputFile(r.route)), 'utf8'), r.data), r.code));
      });
    },

    generateBundle(_, bundle) {
      const chunks = Object.values(bundle).filter((c) => c.type === 'chunk');
      const byFile = new Map(chunks.map((c) => [c.fileName, c]));
      const deps = (chunk, seen = new Set()) => {
        for (const file of chunk.imports) {
          if (seen.has(file)) continue;
          seen.add(file);
          deps(byFile.get(file), seen);
        }
        return seen;
      };

      for (const chunk of chunks.filter((c) => c.isEntry)) {
        const route = routes.find((r) => r.id === chunk.name);
        if (!route) continue;
        const files = [chunk, ...[...deps(chunk)].map((f) => byFile.get(f))];
        const css = [...new Set(files.flatMap((c) => [...(c.viteMetadata?.importedCss || [])]))];
        const head =
          [...deps(chunk)].map((f) => `\n    <link rel="modulepreload" crossorigin href="/${f}">`).join('') +
          css.map((f) => `\n    <link rel="stylesheet" crossorigin href="/${f}">`).join('');
        const entry = `<script type="module" crossorigin src="/${chunk.fileName}"></script>`;
        this.emitFile({ type: 'asset', fileName: outputFile(route), source: pageHtml(route, entry, head) });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), sitePages()],
  // npm run dev: the backend (server/, PORT in server/.env) answers /api and /uploads
  server: { proxy: { '/api': API, '/uploads': API } },
  preview: { proxy: { '/api': API, '/uploads': API } },
  build: {
    // public/assets holds the site's images, media, fonts and theme files;
    // keep Vite's own bundle in a separate folder
    assetsDir: 'bundle',
    chunkSizeWarningLimit: 1500,
  },
});
