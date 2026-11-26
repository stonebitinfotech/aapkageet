import itemsTemplate from '../templates/cart-items.html?raw';
import itemsEmptyTemplate from '../templates/cart-items-empty.html?raw';
import footerTemplate from '../templates/cart-footer.html?raw';
import footerEmptyTemplate from '../templates/cart-footer-empty.html?raw';
import bubbleTemplate from '../templates/cart-icon-bubble.html?raw';
import { cartJson } from '../cart';
import { productByVariant } from '../catalog';
import { formatMoney } from '../money';
import { parse, serialize, escapeHtml, sectionInner } from './dom';

/*
 * Server-side rendering of the cart page sections, done in the browser.
 * Built from the store's own HTML for those sections (src/storefront/templates).
 */

export const CART_ITEMS_ID = 'template--28565731541092__cart-items';
export const CART_FOOTER_ID = 'template--28565731541092__cart-footer';

function viewPayload(cart) {
  return JSON.stringify({
    context: 'page',
    cart: {
      totalQuantity: cart.item_count,
      cost: { totalAmount: { amount: (cart.total_price / 100).toFixed(1), currencyCode: 'INR' } },
      lines: cart.items.map((i) => ({
        id: i.key,
        quantity: i.quantity,
        cost: { totalAmount: { amount: (i.final_line_price / 100).toFixed(1), currencyCode: 'INR' } },
      })),
      discountCodes: [],
    },
  });
}

function fillRow(row, item, index) {
  const product = productByVariant(item.variant_id);
  const n = String(index);
  // the store double-escapes the title in these labels; kept identical
  const label = escapeHtml(escapeHtml(item.product_title));

  row.id = `CartItem-${n}`;
  row.querySelectorAll('a.cart-item__link, a.cart-item__name').forEach((a) => a.setAttribute('href', item.url));
  row.querySelector('.cart-item__name').textContent = item.product_title;

  const media = row.querySelector('.cart-item__image-container');
  const img = row.querySelector('img.cart-item__image');
  if (product.image) {
    img.setAttribute('src', product.image.w300);
    img.setAttribute('height', String(Math.round(150 / product.image.aspect)));
  } else if (media) {
    media.remove();
  }

  row.querySelector('.cart-item__details .product-option').textContent = `\n                          ${formatMoney(item.price)}\n                        `;
  row.querySelectorAll('.cart-item__price-wrapper .price').forEach((el) => {
    el.textContent = `\n                            ${formatMoney(item.final_line_price)}\n                          `;
  });

  row.querySelector('label[for^="Quantity-"]').setAttribute('for', `Quantity-${n}`);
  const [minus, plus] = row.querySelectorAll('.quantity__button .visually-hidden');
  minus.innerHTML = `Decrease quantity for ${label}`;
  plus.innerHTML = `Increase quantity for ${label}`;

  const input = row.querySelector('.quantity__input');
  input.setAttribute('data-quantity-variant-id', String(item.variant_id));
  input.setAttribute('data-quantity-line-key', item.key);
  input.setAttribute('value', String(item.quantity));
  input.setAttribute('data-cart-quantity', String(item.quantity));
  input.setAttribute('aria-label', `Quantity for ${escapeHtml(item.product_title)}`);
  input.id = `Quantity-${n}`;
  input.setAttribute('data-index', n);

  const remove = row.querySelector('cart-remove-button');
  remove.id = `Remove-${n}`;
  remove.setAttribute('data-index', n);
  const removeLink = remove.querySelector('a');
  removeLink.setAttribute('href', `/cart/change?id=${item.key}&quantity=0`);
  removeLink.setAttribute('aria-label', `Remove ${escapeHtml(item.product_title)}`);

  row.querySelector('.cart-item__error').id = `Line-item-error-${n}`;
  return row;
}

function renderItems(cart) {
  if (!cart.items.length) return itemsEmptyTemplate;
  const doc = parse(itemsTemplate);
  const tbody = doc.querySelector('tbody');
  const rowTemplate = tbody.querySelector('tr.cart-item');
  tbody.replaceChildren(...cart.items.map((item, i) => fillRow(rowTemplate.cloneNode(true), item, i + 1)));
  doc.querySelector('cart-items').setAttribute('view-event-payload', viewPayload(cart));
  return serialize(doc);
}

function renderFooter(cart) {
  if (!cart.items.length) return footerEmptyTemplate;
  const doc = parse(footerTemplate);
  doc.querySelector('.totals__total-value').textContent = formatMoney(cart.total_price);
  return serialize(doc);
}

function renderBubble(cart) {
  const doc = parse(bubbleTemplate);
  const bubble = doc.querySelector('.cart-count-bubble');
  if (!cart.item_count) bubble?.remove();
  else {
    bubble.querySelector('[aria-hidden]').textContent = String(cart.item_count);
    bubble.querySelector('.visually-hidden').textContent = `${cart.item_count} ${cart.item_count === 1 ? 'item' : 'items'}`;
  }
  return serialize(doc);
}

const liveRegion = (cart) =>
  `<div id="shopify-section-cart-live-region-text" class="shopify-section">New estimated total: ${formatMoney(cart.total_price)}\n</div>`;

/* Full section HTML (with its shopify-section wrapper), as the Section Rendering API returns it. */
export function renderCartSection(id, cart = cartJson()) {
  if (id === CART_ITEMS_ID || id === 'main-cart-items') return renderItems(cart);
  if (id === CART_FOOTER_ID || id === 'main-cart-footer') return renderFooter(cart);
  if (id === 'cart-icon-bubble') return renderBubble(cart);
  if (id === 'cart-live-region-text') return liveRegion(cart);
  return null;
}

/* Section content for the first render of the cart page. */
export const cartSectionInner = (id) => sectionInner(renderCartSection(id));
