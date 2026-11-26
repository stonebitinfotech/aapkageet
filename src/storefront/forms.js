import successTemplate from './templates/contact-success.html?raw';
import errorTemplate from './templates/contact-error.html?raw';
import { updateCart } from './cart';
import { sendContactMessage } from '../services/api';
import { escapeHtml, parse } from './render/dom';

/*
 * Forms that used to post to Shopify:
 *  - cart page "Check out"  → /checkout
 *  - "Buy it now"           → /checkout with just that product
 *  - cart quantity "update" → saved in the cart, page reloads (as on the store)
 *  - contact form           → services/api.js (backend)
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

  if (form.id === 'ContactForm') {
    event.preventDefault();
    submitContact(form);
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

/* ---------------- contact form ---------------- */

function showMessage(form, html) {
  form.querySelectorAll('.form-status, .form__message, .form-status-list').forEach((el) => {
    if (el.closest('form') === form) el.remove();
  });
  const fields = form.querySelector('.contact__fields');
  form.insertBefore(parse(html), fields);
  const heading = form.querySelector('.form-status');
  heading?.focus();
  heading?.scrollIntoView({ block: 'center' });
}

function showErrors(form, errors) {
  const items = errors
    .map(({ field, text }) => `<li><a href="#${field}" class="link">${escapeHtml(text)}</a></li>`)
    .join('');
  showMessage(form, errorTemplate.replace('{{errors}}', items));
}

async function submitContact(form) {
  const value = (name) => form.elements[name]?.value.trim() || '';
  const data = {
    name: value('contact[Name]'),
    email: value('contact[email]'),
    phone: value('contact[Phone number]'),
    message: value('contact[Comment]'),
  };

  // the same checks Shopify runs on this form
  if (!data.email) return showErrors(form, [{ field: 'ContactForm-email', text: "Email can't be blank." }]);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return showErrors(form, [{ field: 'ContactForm-email', text: 'Email is invalid.' }]);
  }

  const button = form.querySelector('button[type="submit"]');
  button?.setAttribute('aria-disabled', 'true');
  try {
    await sendContactMessage(data);
    form.reset();
    showMessage(form, successTemplate);
  } catch (error) {
    console.error(error);
    showErrors(form, [{
      field: 'ContactForm-body',
      text: 'Your message could not be sent right now. Please email us at support@aapkageet.in.',
    }]);
  } finally {
    button?.removeAttribute('aria-disabled');
  }
}
