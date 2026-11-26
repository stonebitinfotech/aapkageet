import pillTemplate from '../templates/facet-pill.html?raw';
import { productById } from '../catalog';
import { formatMoney, formatAmount } from '../money';
import { parse, serialize } from './dom';

/*
 * Filtering and sorting of a product grid (collection pages and search results), producing
 * the same section HTML the store's server returns for a given URL, e.g.
 *   /collections/all?filter.v.availability=1&filter.v.price.gte=100&sort_by=price-ascending
 *
 * options:
 *   base        section HTML that contains a card for every product in `universe`
 *   empty       section HTML the store returns when no product matches the filters
 *   universe    product ids before filtering, in the default order
 *   orderFor    (sort_by) => ids in the store's order for that sort, or null for the default order
 *   path        page path used in reset / remove links ("/collections/all", "/search")
 *   noun        "product" on collections, "result" on search
 *   maxPrice    highest price in paise for the price filter (search pages show the highest result price)
 *   params      URLSearchParams of the request
 */

const AVAIL = 'filter.v.availability';
const GTE = 'filter.v.price.gte';
const LTE = 'filter.v.price.lte';

const cardId = (li) =>
  (li.querySelector('product-component')?.getAttribute('view-event-payload') || '').match(/"id":(\d+)/)?.[1];

const encode = (text) => encodeURIComponent(text).replace(/%20/g, '+');

function linkWithout(path, params, drop) {
  const kept = [...params].filter(([k, v]) => !drop(k, v) && k !== 'section_id' && k !== 'page');
  const query = kept.map(([k, v]) => `${encode(k)}=${encode(v)}`).join('&');
  return query ? `${path}?${query}` : path;
}

function setClass(el, name, on) {
  const value = el.getAttribute('class') || '';
  const has = new RegExp(`(^|\\s)${name}(?=\\s|$)`).test(value);
  if (on && !has) el.setAttribute('class', value.replace(/(\s*)$/, ` ${name}$1`));
  if (!on && has) el.setAttribute('class', value.replace(new RegExp(`\\s*${name}(?=\\s|$)`), ''));
}

function replaceCount(el, text) {
  // keep the whitespace around the number the way the theme prints it
  for (const node of el.childNodes) {
    if (node.nodeType === 3 && /\d/.test(node.nodeValue)) {
      node.nodeValue = node.nodeValue.replace(/\d+(?: of \d+)? (?:products?|results?)/, text);
      return;
    }
  }
}

export function renderGridSection({ base, empty, universe, orderFor, path, noun = 'product', maxPrice = null, params }) {
  const plural = (n) => (n === 1 ? noun : `${noun}s`);
  const availability = params.getAll(AVAIL);
  const gte = params.get(GTE) ? parseFloat(params.get(GTE)) : null;
  const lte = params.get(LTE) ? parseFloat(params.get(LTE)) : null;
  const sortBy = params.get('sort_by');
  const filtered = availability.length > 0 || gte != null || lte != null;

  const priceOk = (p) => {
    const rupees = p.variant.price / 100;
    return (gte == null || rupees >= gte) && (lte == null || rupees <= lte);
  };
  const availOk = (p) => !availability.length || availability.includes(p.variant.available ? '1' : '0');

  const all = universe.map(productById).filter(Boolean);
  let result = all.filter((p) => priceOk(p) && availOk(p)).map((p) => String(p.id));
  const order = sortBy ? orderFor(sortBy) : null;
  if (order) result = order.filter((id) => result.includes(String(id))).map(String);

  const doc = parse(result.length ? base : empty);

  /* ----- product cards ----- */
  // collections: <ul id="product-grid">; search: <div id="product-grid"><ul class="product-grid">
  const listOf = (root) => {
    const el = root.querySelector('#product-grid');
    return el && el.tagName !== 'UL' ? el.querySelector('ul') : el;
  };
  const grid = listOf(doc);
  if (grid) {
    const cards = new Map([...listOf(parse(base)).querySelectorAll(':scope > li.grid__item')].map((li) => [cardId(li), li]));
    grid.replaceChildren(...result.map((id) => cards.get(id)).filter(Boolean).map((li) => li.cloneNode(true)));
  }

  /* ----- counts ----- */
  const total = all.length;
  // the store says "3 of 6 products" only when filters actually hide something
  const countText = filtered && result.length !== total ? `${result.length} of ${total} ${plural(total)}` : `${result.length} ${plural(result.length)}`;
  doc.querySelectorAll('#ProductCount, #ProductCountDesktop, .mobile-facets__count').forEach((el) => replaceCount(el, countText));
  const count = doc.querySelector('#ProductCount');
  if (count) count.setAttribute('data-product-count', String(result.length));
  const collection = doc.querySelector('collection-component');
  if (collection) {
    collection.setAttribute('view-event-payload',
      collection.getAttribute('view-event-payload').replace(/"productsCount":\d+/, `"productsCount":${result.length}`));
  }

  /* ----- availability checkboxes ----- */
  const inPriceRange = all.filter(priceOk);
  doc.querySelectorAll(`input[name="${AVAIL}"]`).forEach((input) => {
    const n = inPriceRange.filter((p) => (p.variant.available ? '1' : '0') === input.value).length;
    const checked = availability.includes(input.value);
    const label = input.closest('label');
    if (checked) input.setAttribute('checked', ''); else input.removeAttribute('checked');
    if (n === 0 && !checked) input.setAttribute('disabled', ''); else input.removeAttribute('disabled');
    setClass(label, 'active', checked);
    setClass(label, 'disabled', n === 0 && !checked);
    label.querySelectorAll('.facet-checkbox__text, .visually-hidden').forEach((span) => {
      for (const node of span.childNodes) {
        if (node.nodeType !== 3) continue;
        node.nodeValue = node.nodeValue
          .replace(/\((\d+)\)/, `(${n})`)
          .replace(/\((\d+) products?\)/, `(${n} ${n === 1 ? 'product' : 'products'})`);
      }
    });
  });
  doc.querySelectorAll(`[id^="Details-${AVAIL}"]`).forEach((details) => {
    details.querySelector('summary')?.setAttribute('aria-label', `Availability (${availability.length} selected)`);
    const selected = details.querySelector('.facets__selected');
    if (selected) selected.textContent = `${availability.length} selected`;
  });

  /* ----- price filter range (search: highest price among the results) ----- */
  if (maxPrice != null) {
    const max = formatAmount(maxPrice / 100);
    doc.querySelectorAll(`input[name="${LTE}"], input[name="${GTE}"]`).forEach((input) => {
      if (input.hasAttribute('data-max')) input.setAttribute('data-max', max);
      if (input.name === LTE) input.setAttribute('placeholder', max);
    });
    doc.querySelectorAll('price-range').forEach((el) => el.hasAttribute('data-max') && el.setAttribute('data-max', max));
    doc.querySelectorAll('.facets__selected').forEach((el) => {
      if (/highest price/.test(el.textContent)) el.textContent = `The highest price is ${formatMoney(maxPrice)}`;
    });
  }

  /* ----- price inputs ----- */
  for (const [name, value] of [[GTE, gte], [LTE, lte]]) {
    doc.querySelectorAll(`input[name="${name}"]`).forEach((input) => {
      if (value == null) input.removeAttribute('value'); else input.setAttribute('value', formatAmount(value));
    });
  }

  /* ----- reset / clear links of each filter ----- */
  const isAvail = (k) => k === AVAIL;
  const isPrice = (k) => k === GTE || k === LTE;
  doc.querySelectorAll('a.facets__reset, a.mobile-facets__clear').forEach((a) => {
    const details = a.closest('details');
    if (!details) return;
    if (details.id.includes(AVAIL)) a.setAttribute('href', linkWithout(path, params, (k) => isAvail(k) || isEmptyPrice(k, params)));
    else if (details.id.includes('filter.v.price')) a.setAttribute('href', linkWithout(path, params, (k) => isPrice(k)));
  });

  /* ----- active filter pills ----- */
  const rangeMax = doc.querySelector(`input[name="${LTE}"]`)?.getAttribute("placeholder") || "0";
  const pills = [];
  for (const value of availability) {
    pills.push({
      label: `Availability: ${value === '1' ? 'In stock' : 'Out of stock'}`,
      href: linkWithout(path, params, (k, v) => (k === AVAIL && v === value) || isEmptyPrice(k, params)),
    });
  }
  if (gte != null || lte != null) {
    pills.push({
      label: `${formatMoney((gte ?? 0) * 100)} - ${formatMoney((lte ?? parseFloat(rangeMax)) * 100)}`,
      href: linkWithout(path, params, isPrice),
    });
  }
  doc.querySelectorAll('.active-facets').forEach((box) => {
    const removeAll = box.querySelector('facet-remove.active-facets__button-wrapper');
    for (const pill of pills) {
      const node = parse(pillTemplate.replace('{{href}}', pill.href).replace('{{label}}', pill.label));
      box.insertBefore(node, removeAll);
    }
  });

  /* ----- sort dropdowns ----- */
  if (sortBy) {
    doc.querySelectorAll('select[name="sort_by"] option').forEach((option) => {
      if (option.value === sortBy) option.setAttribute('selected', 'selected');
      else option.removeAttribute('selected');
    });
  }

  return serialize(doc);
}

/* empty price inputs are sent as "filter.v.price.gte=" and dropped from links by the store */
function isEmptyPrice(k, params) {
  return (k === GTE || k === LTE) && !params.get(k);
}
