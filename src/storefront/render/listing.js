import gridAll from '../templates/grid-all.html?raw';
import gridAllEmpty from '../templates/grid-all-empty.html?raw';
import gridFrontpage from '../templates/grid-frontpage.html?raw';
import gridFrontpageEmpty from '../templates/grid-frontpage-empty.html?raw';
import searchAll from '../templates/search-all.html?raw';
import searchAllEmpty from '../templates/search-all-empty.html?raw';
import searchNone from '../templates/search-none.html?raw';
import orders from '../data/sort-orders.json';
import { renderGridSection } from './grid';
import { searchProducts } from '../search';
import { productById } from '../catalog';
import { escapeHtml } from './dom';

/*
 * Product listings as the store's Section Rendering API returns them:
 *   /collections/all|frontpage?section_id=…&sort_by=…&filter.v.…
 *   /search?section_id=…&q=…
 */

const COLLECTIONS = {
  '/collections/all': { key: 'all', base: gridAll, empty: gridAllEmpty },
  '/collections/frontpage': { key: 'frontpage', base: gridFrontpage, empty: gridFrontpageEmpty },
};

const encode = (text) => encodeURIComponent(text).replace(/%20/g, '+');

/* The search templates were saved for the query "*" (all products) / "zzqqxxjj" (no results). */
function withQuery(template, placeholder, q) {
  const escaped = escapeHtml(q);
  return template
    .split(`q=${placeholder === '*' ? '%2A' : placeholder}`).join(`q=${encode(q)}`)
    .split(`q=${placeholder}`).join(`q=${encode(q)}`)
    .split(`value="${placeholder}"`).join(`value="${escaped}"`)
    .split(`“${placeholder}”`).join(`“${escaped}”`)
    .split(`&quot;${placeholder}&quot;`).join(`&quot;${escaped}&quot;`);
}

export function searchSection(q, params) {
  const results = searchProducts(q);
  if (!results.length) return { html: withQuery(searchNone, 'zzqqxxjj', q), count: 0 };
  const maxPrice = Math.max(...results.map((id) => productById(id)?.variant.price || 0));
  const html = renderGridSection({
    base: withQuery(searchAll, '*', q),
    empty: withQuery(searchAllEmpty, '*', q),
    universe: results,
    orderFor: (sort) => (sort === 'relevance' ? null : orders[`all|${sort}`] || null),
    path: '/search',
    noun: 'result',
    maxPrice,
    params,
  });
  return { html, count: results.length };
}

export function collectionSection(path, params) {
  const c = COLLECTIONS[path];
  if (!c) return null;
  return renderGridSection({
    base: c.base,
    empty: c.empty,
    universe: orders[`${c.key}|manual`],
    orderFor: (sort) => orders[`${c.key}|${sort}`] || null,
    path,
    params,
  });
}

export async function renderListingSection(path, params) {
  if (path === '/search') return params.get('q') ? searchSection(params.get('q'), params).html : null;
  return collectionSection(path, params);
}
