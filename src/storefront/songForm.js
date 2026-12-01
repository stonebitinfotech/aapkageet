import { createOrder, verifyPayment } from '../services/api';
import { clearCart } from './cart';
import { runTestPayment } from '../services/testPayment';

/*
 * The "Create your song" popup form (EasySell) on the product page.
 * It used to send the order to the EasySell app, which created it on the old store and redirected there.
 * Now its calls stay on this site: the order (with every form answer) is saved in our backend
 * and paid with Razorpay, then the customer lands on our thank-you page.
 */

const HOSTS = /(^|\.)(tyslo\.com|geteasysell\.com)$/;

export const isFormAppUrl = (url) => HOSTS.test(url.hostname);

const json = (data, headers = {}) =>
  new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json', ...headers } });

/* fetch() answers for every EasySell server call */
export async function handleFormAppRequest(url, init = {}) {
  if (url.hostname === 'ip.geteasysell.com') return json({}, { 'es-country': 'IN' });
  if (/\/order\/new$/.test(url.pathname)) return placeOrder(init.body);
  // analytics, abandoned-cart pings, address lookup, OTP, upsell funnels: not used
  if (/\/places\//.test(url.pathname)) return json({ predictions: [], status: 'ZERO_RESULTS' });
  return json({ success: false, errors: [] });
}

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load the payment window. Please check your internet and try again.'));
    document.head.appendChild(script);
  });
}

/* form field title → plain text label ("<p>…</p>" titles and emoji kept as typed) */
const plain = (text) => String(text ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

const valueOf = (v) => {
  if (v == null) return '';
  if (Array.isArray(v)) return v.map(valueOf).filter(Boolean).join(', ');
  if (typeof v === 'object') return valueOf(v.label ?? v.value ?? v.code ?? '');
  return String(v).trim();
};

const failed = (message) => json({ success: false, errors: [{ message }] });

async function placeOrder(body) {
  let request;
  try { request = JSON.parse(typeof body === 'string' ? body : await new Response(body).text()); } catch { return failed('Something went wrong. Please try again.'); }

  const data = request.data || {};
  const field = (key) => valueOf(data[key]?.value);
  const email = field('email');
  const name = field('first_name');
  const phone = field('phone');
  const discountCode = valueOf(data.discount?.code ?? data.discount?.value ?? data.discount) || null;

  const skip = new Set(['discount', 'country']);
  const details = Object.entries(data)
    .filter(([key, entry]) => !skip.has(key) && entry && typeof entry === 'object' && 'value' in entry)
    .map(([key, entry]) => ({ label: plain(entry.title) || key, value: valueOf(entry.value) }))
    .filter((d) => d.value);

  const items = (request.cart || []).map((item) => ({
    variantId: item.variant_id ?? item.id,
    productId: item.product_id,
    title: item.product_title || item.title,
    quantity: item.quantity,
    price: item.price,
  }));

  const [firstName, ...rest] = name.split(' ');
  const result = await payForSong({
    email,
    name,
    phone,
    billingAddress: { country: 'IN', firstName, lastName: rest.join(' '), address: field('address'), city: field('city'), state: field('province'), pin: field('zip') },
    items,
    discountCode,
    details,
  });
  return failed(result.message);
}

/*
 * Saves the song order (with every form answer) and takes the payment: Razorpay, or the fake
 * payment window in test mode. On success the page moves to the thank-you page and this never
 * resolves (the form stays busy); otherwise it resolves to { ok: false, message }.
 * Used by the chat-style song form (window.sgCheckout.pay) and the old EasySell form above.
 */
export async function payForSong({ email, name, phone, billingAddress, items, discountCode, details }) {
  const failure = (message) => ({ ok: false, message });
  let order;
  try {
    order = await createOrder({ email, phone, billingAddress, items, discountCode, details, source: 'song-form' });
    if (!order.testPayment) await loadRazorpay();
  } catch (error) {
    return failure(error.status && error.status < 500 || error.status === 503 ? error.message : 'Something went wrong while starting your payment. Please try again.');
  }

  // Test mode (backend TEST_PAYMENTS=true): fake payment window instead of Razorpay, no money moves.
  if (order.testPayment) {
    const result = await runTestPayment(order);
    if (result.status === 'paid') {
      clearCart();
      window.location.href = result.redirectUrl || '/';
      return new Promise(() => {}); // keep the form busy while the thank-you page loads
    }
    return failure(result.status === 'failed' ? result.message : 'Payment was not completed. You can try again.');
  }

  // The form keeps its "loading" state until this answer comes back: closing the payment window re-enables it.
  return new Promise((resolve) => {
    const razorpay = new window.Razorpay({
      key: order.razorpayKeyId,
      order_id: order.razorpayOrderId,
      amount: order.amount,
      currency: order.currency || 'INR',
      name: 'aapkageet.in',
      description: items[0]?.title,
      prefill: { email, name, contact: phone },
      handler: async (payment) => {
        try {
          const result = await verifyPayment({ orderId: order.orderId, ...payment });
          clearCart();
          window.location.href = result.redirectUrl || '/';
        } catch {
          resolve(failure(`We received your payment but could not confirm it automatically. Please contact us with order ${order.number}.`));
        }
      },
      modal: { ondismiss: () => resolve(failure('Payment was not completed. You can try again.')) },
    });
    razorpay.on('payment.failed', () => {}); // Razorpay shows the reason and lets the customer retry
    razorpay.open();
  });
}
