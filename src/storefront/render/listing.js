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
 *   /search?section_id=…&q=…
 */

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

export async function renderListingSection(path, params) {
  if (path !== '/search' || !params.get('q')) return null;
  return searchSection(params.get('q'), params).html;
}
