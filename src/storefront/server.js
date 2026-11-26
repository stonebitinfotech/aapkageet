import { addItem, cartJson, changeItem, clearCart, updateCart } from './cart';

/*
 * Answers the requests the theme scripts and the order form send to Shopify
 * (/cart/add, /cart/change, /search/suggest, ?section_id=… for filters, …),
 * with the same responses, computed in the browser.
 * Returns null for anything else so the request goes to the network as usual.
 */

const json = (data, status = 200) => ({ status, type: 'application/json; charset=utf-8', body: JSON.stringify(data) });
const html = (text) => ({ status: 200, type: 'text/html; charset=utf-8', body: text });

/* Request bodies arrive as FormData, JSON or url-encoded text. Normalise to entries. */
function readBody(body) {
  if (!body) return { entries: [], data: {} };
  if (body instanceof FormData || body instanceof URLSearchParams) {
    const entries = [...body.entries()];
    return { entries, data: Object.fromEntries(entries) };
  }
  if (typeof body === 'string') {
    try {
      const data = JSON.parse(body);
      return { entries: Object.entries(data), data };
    } catch {
      const entries = [...new URLSearchParams(body).entries()];
      return { entries, data: Object.fromEntries(entries) };
    }
  }
  return { entries: Object.entries(body), data: body };
}

const properties = (entries) =>
  Object.fromEntries(entries.filter(([k]) => /^properties\[.+\]$/.test(k)).map(([k, v]) => [k.slice(11, -1), v]));

/* "sections" can be a list, a comma-separated string, or repeated form fields */
function requestedSections(entries, data, url) {
  const raw = data.sections ?? url.searchParams.get('sections');
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return entries.filter(([k]) => k === 'sections').flatMap(([, v]) => String(v).split(',')).filter(Boolean);
}

async function withSections(payload, names) {
  if (!names.length) return payload;
  const { renderCartSection } = await import('./render/cart');
  const cart = cartJson();
  payload.sections = Object.fromEntries(names.map((name) => [name, renderCartSection(name, cart)]));
  return payload;
}

export async function handleRequest(method, url, body) {
  const path = url.pathname.replace(/\/$/, '') || '/';
  const sectionId = url.searchParams.get('section_id');
  const { entries, data } = readBody(body);

  /* ---------------- cart ---------------- */
  if (/^\/cart\/add(\.js|\.json)?$/.test(path) && method === 'POST') {
    const items = data.items
      ? data.items
      : [{ id: data.id, quantity: data.quantity, properties: data.properties || properties(entries) }];
    const added = [];
    for (const item of items) {
      const result = addItem(item.id, Number(item.quantity) || 1, item.properties || {});
      if (result.error) return json({ status: 422, message: 'Cart Error', description: result.error.description }, 422);
      added.push(result.item);
    }
    const payload = data.items ? { items: added } : added[0];
    return json(await withSections(payload, requestedSections(entries, data, url)));
  }

  if (/^\/cart\/change(\.js|\.json)?$/.test(path)) {
    const params = method === 'GET' ? Object.fromEntries(url.searchParams) : data;
    changeItem({ line: params.line, id: params.id, quantity: Number(params.quantity) });
    if (method === 'GET') return html(''); // a plain link: the page reloads itself
    return json(await withSections(cartJson(), requestedSections(entries, data, url)));
  }

  if (/^\/cart\/update(\.js|\.json)?$/.test(path)) {
    if (method === 'POST') {
      const updates = data.updates || Object.fromEntries(entries.filter(([k]) => k.startsWith('updates[')).map(([k, v]) => [k.slice(8, -1), v]));
      updateCart({ updates, attributes: data.attributes, note: data.note });
    }
    return json(await withSections(cartJson(), requestedSections(entries, data, url)));
  }

  if (/^\/cart\/clear(\.js|\.json)?$/.test(path)) {
    clearCart();
    return json(cartJson());
  }

  if (path === '/cart.js' || path === '/cart.json' || (path === '/cart' && !sectionId && method === 'GET' && url.searchParams.has('view'))) {
    return json(cartJson());
  }

  if (path === '/cart' && sectionId) {
    const { renderCartSection } = await import('./render/cart');
    return html(renderCartSection(sectionId));
  }

  /* ---------------- Shopify Storefront API (used by the order form for discounts) ---------------- */
  if (/^\/api\/[\w-]+\/graphql\.json$/.test(path)) {
    return json({ errors: [{ message: 'The Storefront API is not available on this site.' }] });
  }

  /* ---------------- search suggestions ---------------- */
  if (path === '/search/suggest' || path === '/search/suggest.json') {
    const { renderPredictive } = await import('./render/predictive');
    return html(await renderPredictive(url.searchParams.get('q') || ''));
  }

  /* ---------------- filters & sorting (Section Rendering API) ---------------- */
  if (sectionId && (path === '/search' || path.startsWith('/collections/'))) {
    const { renderListingSection } = await import('./render/listing');
    const out = await renderListingSection(path, url.searchParams);
    if (out != null) return html(out);
  }

  return null;
}
