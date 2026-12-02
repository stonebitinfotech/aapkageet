/*
 * Meta Pixel events sent by the site's own code.
 * The base code (fbq('init', …) + PageView) is pasted ONCE in Admin → Settings → Custom code → Header code;
 * this file only adds conversion events on top of it. Without the base code every call is a no-op.
 */

const ready = () => typeof window !== 'undefined' && typeof window.fbq === 'function';

export function track(event, params = {}, eventId) {
  if (!ready()) return;
  try {
    if (eventId) window.fbq('track', event, params, { eventID: String(eventId) });
    else window.fbq('track', event, params);
  } catch { /* tracking must never break the page */ }
}

/* Sent once per browser for `key`: reloading or going back to the thank-you page does not count the sale twice. */
export function trackOnce(key, event, params, eventId) {
  if (!ready()) return;
  const storageKey = `fbq-sent:${key}`;
  try {
    if (localStorage.getItem(storageKey)) return;
    localStorage.setItem(storageKey, String(Date.now()));
  } catch { /* storage blocked: send anyway, eventID still lets Meta drop duplicates */ }
  track(event, params, eventId);
}

/* "ViewContent" for the product shown on this page (window.__SITE_DATA__.product, price in paise). */
export function trackViewContent(product) {
  if (!product) return;
  track('ViewContent', {
    content_type: 'product',
    content_ids: [String(product.variantId || product._id)],
    content_name: product.title,
    value: (product.price || 0) / 100,
    currency: 'INR',
  });
}
