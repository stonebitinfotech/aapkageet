import { updateCart } from './cart';

/*
 * Forms that used to post to Shopify:
 *  - cart page "Check out"  → /checkout
 *  - "Buy it now"           → /checkout with just that product
 *  - cart quantity "update" → saved in the cart, page reloads (as on the store)
 */

let attached = false;

export function enhanceForms() {
  if (attached) return;
  attached = true;
  document.addEventListener('submit', onSubmit, true);
  document.addEventListener('click', onBuyNow, true);
}

function onSubmit(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;

  if (form.id === 'cart') {
    event.preventDefault();
    if (event.submitter?.name === 'checkout') {
      window.location.href = '/checkout';
      return;
    }
    const updates = {};
    for (const input of form.querySelectorAll('input[name="updates[]"]')) {
      updates[input.dataset.quantityLineKey || input.dataset.quantityVariantId] = input.value;
    }
    updateCart({ updates });
    window.location.reload();
    return;
  }
}

/* The store's "Buy it now" goes straight to checkout with only this product. */
function onBuyNow(event) {
  const button = event.target.closest?.('.shopify-payment-button__button');
  if (!button) return;
  event.preventDefault();
  event.stopPropagation();
  const scope = button.closest('product-info') || button.closest('form') || document;
  const variant = scope.querySelector('form[data-type="add-to-cart-form"] input[name="id"]')?.value
    || scope.querySelector('input[name="id"]')?.value;
  const quantity = Math.max(1, parseInt(scope.querySelector('input[name="quantity"]')?.value, 10) || 1);
  if (variant) window.location.href = `/checkout?items=${variant}:${quantity}`;
}

