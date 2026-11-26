import { productByVariant } from './catalog';

/*
 * The cart, kept in the browser (localStorage) and returned in the same JSON shape as
 * Shopify's /cart.js, so the theme and the order form read it unchanged.
 * When the Node.js backend exists, checkout sends these lines to it (see services/api.js).
 */

const KEY = 'sop-cart';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Array.isArray(saved.lines)) return saved;
  } catch { /* empty or unreadable: start fresh */ }
  return { token: newToken(), note: '', attributes: {}, lines: [] };
}

function newToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
}

let state = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(state));

const lineKey = (variantId, properties) => {
  const text = JSON.stringify(properties || {});
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return `${variantId}:${hash.toString(16).padStart(8, '0')}${'0'.repeat(24)}`;
};

/* ---------- Shopify-shaped JSON ---------- */

export function itemJson(line) {
  const p = productByVariant(line.variantId);
  const v = p.variant;
  const linePrice = v.price * line.quantity;
  const image = p.image
    ? { alt: p.title, aspect_ratio: p.image.aspect, height: p.image.height, url: p.image.src, width: p.image.width }
    : null;
  return {
    id: v.id,
    properties: line.properties || {},
    quantity: line.quantity,
    variant_id: v.id,
    key: line.key,
    title: p.title,
    product_title: p.title,
    variant_title: null,
    price: v.price,
    original_price: v.price,
    presentment_price: v.price / 100,
    discounted_price: v.price,
    line_price: linePrice,
    original_line_price: linePrice,
    total_discount: 0,
    discounts: [],
    sku: v.sku,
    grams: 0,
    vendor: p.vendor,
    taxable: v.taxable,
    product_id: p.id,
    product_has_only_default_variant: true,
    gift_card: false,
    final_price: v.price,
    final_line_price: linePrice,
    url: `${p.url}?variant=${v.id}`,
    featured_image: image,
    image: image ? image.url : null,
    handle: p.handle,
    requires_shipping: v.requiresShipping,
    product_type: p.type,
    untranslated_product_title: p.title,
    product_description: p.description,
    variant_options: ['Default Title'],
    options_with_values: [{ name: 'Title', value: 'Default Title' }],
    line_level_discount_allocations: [],
    line_level_total_discount: 0,
  };
}

export function cartJson() {
  const items = state.lines.filter((l) => productByVariant(l.variantId)).map(itemJson);
  const total = items.reduce((sum, i) => sum + i.final_line_price, 0);
  return {
    token: state.token,
    note: state.note,
    attributes: state.attributes,
    original_total_price: total,
    total_price: total,
    total_discount: 0,
    total_weight: 0,
    item_count: items.reduce((sum, i) => sum + i.quantity, 0),
    items,
    requires_shipping: items.some((i) => i.requires_shipping),
    currency: 'INR',
    items_subtotal_price: total,
    cart_level_discount_applications: [],
    discount_codes: [],
  };
}

/* ---------- changes ---------- */

export function addItem(variantId, quantity = 1, properties = {}) {
  if (!productByVariant(variantId)) {
    return { error: { status: 404, message: 'Cart Error', description: 'Cannot find variant' } };
  }
  const key = lineKey(variantId, properties);
  let line = state.lines.find((l) => l.key === key);
  if (line) line.quantity += quantity;
  // like the store: the newest product is listed first
  else state.lines.unshift((line = { key, variantId: String(variantId), quantity, properties }));
  save();
  return { item: { ...itemJson(line), quantity } };
}

/* Shopify's /cart/change: by 1-based line number, by line key, or by variant id. */
export function changeItem({ line, id, quantity }) {
  let index = -1;
  if (line) index = Number(line) - 1;
  else if (id != null) index = state.lines.findIndex((l) => l.key === String(id) || l.variantId === String(id));
  if (index < 0 || index >= state.lines.length) return { error: 'no line' };
  const before = state.lines[index];
  if (quantity <= 0) state.lines.splice(index, 1);
  else before.quantity = quantity;
  save();
  return { changed: before };
}

export function updateCart({ updates, attributes, note }) {
  if (attributes) Object.assign(state.attributes, attributes);
  if (note != null) state.note = note;
  if (updates) {
    for (const [id, qty] of Object.entries(updates)) {
      const index = state.lines.findIndex((l) => l.key === id || l.variantId === id);
      if (index >= 0) changeItem({ line: index + 1, quantity: Number(qty) });
      else if (Number(qty) > 0) addItem(id, Number(qty));
    }
  }
  save();
}

export function clearCart() {
  state.lines = [];
  save();
}

export const cartLines = () => state.lines.map((l) => ({ ...l }));
