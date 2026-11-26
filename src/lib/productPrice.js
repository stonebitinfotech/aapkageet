import { siteData } from './siteData';

/*
 * Prices on a product page come from the product in the admin panel (Products → price / compare-at price),
 * so the page, the order form and the amount charged always match. Elements opt in with:
 *
 *   data-price                     → "₹299"
 *   data-compare-price             → "₹1,499"   (hidden when there is no higher compare-at price)
 *   data-save="SAVE {percent}% …"  → "SAVE 80% …" (hidden with it)
 *
 * Without the backend (plain static build) there is no product data and the page keeps its saved prices.
 */

const rupees = (paise) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export function applyProductPrice(root = document) {
  const product = siteData?.product;
  if (!product?.price) return;
  const compare = product.compareAtPrice > product.price ? product.compareAtPrice : null;
  const percent = compare ? Math.round((1 - product.price / compare) * 100) : 0;
  const show = (el, on) => { el.style.display = on ? '' : 'none'; };

  root.querySelectorAll('[data-price]').forEach((el) => { el.textContent = rupees(product.price); });
  root.querySelectorAll('[data-compare-price]').forEach((el) => {
    el.textContent = compare ? rupees(compare) : '';
    show(el, compare);
  });
  root.querySelectorAll('[data-save]').forEach((el) => {
    el.textContent = compare ? el.dataset.save.replace('{percent}', String(percent)) : '';
    show(el, compare);
  });

  // price for link previews and Google (product structured data)
  const amount = (product.price / 100).toFixed(2);
  document.querySelector('meta[property="og:price:amount"]')?.setAttribute('content', amount);
  document.querySelectorAll('script[type="application/ld+json"]').forEach((script) => {
    try {
      const data = JSON.parse(script.textContent);
      const offers = [data.offers].flat().filter((o) => o && 'price' in o);
      if (!offers.length) return;
      offers.forEach((o) => { o.price = amount; });
      script.textContent = JSON.stringify(data);
    } catch { /* not ours to fix */ }
  });
}
