/*
 * Calls to the site's backend (server/ — Node.js + MongoDB).
 * By default the API is on the same domain (/api/…). If it runs elsewhere, set in .env:
 *   VITE_API_URL=https://api.your-domain.com
 *
 * Endpoints (JSON in, JSON out):
 *   POST /api/contact             { name, email, phone, message }                → { ok: true }
 *   POST /api/checkout/discount   { code, items }                                → { ok, code, amount } | { ok: false, message }
 *   POST /api/checkout/order      { email, billingAddress, items, discountCode } → { orderId, razorpayOrderId, razorpayKeyId, amount, currency }
 *   POST /api/checkout/verify     { orderId, razorpay_payment_id, razorpay_order_id, razorpay_signature } → { ok, redirectUrl }
 *   items = [{ variantId, productId, title, quantity, price }]   (price in paise; the server uses its own prices)
 */

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

/* Kept for older imports: the backend is now always used. */
export class ApiNotConfiguredError extends Error {}
export const isApiConfigured = () => true;

async function post(path, data) {
  const response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(data),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.details = body.details;
    throw error;
  }
  return body;
}

/* Contact page form → saved as an enquiry in the admin panel + emailed. */
export const sendContactMessage = ({ name, email, phone, message }) =>
  post('/api/contact', { name, email, phone, message, source: 'contact', page: window.location.pathname });

/* Checkout: check a discount code. */
export const applyDiscountCode = (code, items) => post('/api/checkout/discount', { code, items });

/* Checkout: create the order + Razorpay order, returns what Razorpay Checkout needs. */
export const createOrder = ({ email, phone, billingAddress, items, discountCode, details, source }) =>
  post('/api/checkout/order', { email, phone, billingAddress, items, discountCode, details, source });

/* Checkout: confirm the Razorpay payment on the backend (signature check). */
export const verifyPayment = (payment) => post('/api/checkout/verify', payment);
