import resultsTemplate from '../templates/predictive-plan.html?raw';
import noneTemplate from '../templates/predictive-none.html?raw';
import { suggest } from '../search';
import { productById } from '../catalog';
import { parse, serialize, escapeHtml } from './dom';

/*
 * The search-as-you-type dropdown (/search/suggest?q=…&section_id=predictive-search),
 * rebuilt from the store's own response for "plan".
 */

const encodeQuery = (q) => encodeURIComponent(q).replace(/%20/g, '+');
const searchId = () => Math.random().toString(16).slice(2, 11);

export async function renderPredictive(query) {
  const q = query.trim();
  const { s: queries, p: ids } = suggest(q);
  const items = ids.map(productById).filter(Boolean);
  if (!queries.length && !items.length) return noneTemplate.replace(/zzqqxxjj/g, escapeHtml(q));

  const psid = searchId();
  const doc = parse(resultsTemplate);
  const track = (pos) => `_pos=${pos}&_psq=${encodeQuery(q)}&_psid=${psid}&_ss=e`;

  /* suggested searches */
  const queryList = doc.querySelector('#predictive-search-results-queries-list');
  const queryGroup = queryList?.closest('.predictive-search__result-group');
  if (queryList) {
    const template = queryList.querySelector('li');
    queryList.replaceChildren(...queries.map(([text, styledText], i) => {
      const li = template.cloneNode(true);
      li.id = `predictive-search-option-query-${i + 1}`;
      li.querySelector('a').setAttribute('href', `/search?q=${encodeQuery(text)}&${track(i + 1)}`);
      const p = li.querySelector('p');
      p.setAttribute('aria-label', text);
      p.innerHTML = `\n                    ${styledText}\n                  `;
      return li;
    }));
    if (!queries.length) queryGroup?.remove();
  }

  /* products */
  const productList = doc.querySelector('#predictive-search-results-products-list');
  const productGroup = productList?.closest('.predictive-search__result-group');
  if (productList) {
    const withImage = [...productList.querySelectorAll('li')].find((li) => li.querySelector('img'));
    const withoutImage = [...productList.querySelectorAll('li')].find((li) => !li.querySelector('img'));
    productList.replaceChildren(...items.map((product, i) => {
      const li = (product.image ? withImage : withoutImage || withImage).cloneNode(true);
      li.id = `predictive-search-option-product-${i + 1}`;
      const component = li.querySelector('product-component');
      component?.setAttribute('view-event-payload', JSON.stringify({
        product: { id: product.id, title: product.title, handle: product.handle, selectedVariant: null },
        context: 'search', selectedOptions: [],
      }));
      li.querySelector('a').setAttribute('href', `${product.url}?${track(i + 1)}`);
      const img = li.querySelector('img');
      if (img && product.image) {
        img.setAttribute('src', product.image.w150);
        img.setAttribute('alt', product.title);
        img.setAttribute('height', (50 / product.image.aspect).toFixed(1));
      } else img?.remove();
      li.querySelector('.predictive-search__item-heading').textContent = product.title;
      return li;
    }));
    if (!items.length) productGroup?.remove();
  }

  /* "Search for …" and the screen-reader count */
  const searchFor = doc.querySelector('[data-predictive-search-search-for-text]');
  if (searchFor) searchFor.textContent = `Search for “${q}”`;
  const count = doc.querySelector('[data-predictive-search-live-region-count-value]');
  if (count) {
    const total = queries.length + items.length;
    count.setAttribute('data-total-results', String(total));
    count.textContent = `\n      ${total} results: ${queries.length} suggestions, ${items.length} products\n    `;
  }
  return serialize(doc);
}
