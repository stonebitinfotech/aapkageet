import { Enquiry } from '../models/Enquiry.js';
import { Discount } from '../models/Discount.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { News } from '../models/News.js';
import { Page } from '../models/Page.js';
import { Setting, getSettings } from '../models/Setting.js';
import { asyncHandler, ApiError } from '../utils/http.js';
import { sendMail, mailTemplates } from '../services/mailer.js';
import { createRazorpayOrder, razorpayConfig, verifyPaymentSignature, verifyWebhookSignature } from '../services/payments.js';
import { env } from '../config/env.js';
import { resolvePath, siteData, customCode } from '../services/site.js';
import { sourceFromRequest } from '../services/attribution.js';
import { sendPurchase } from '../services/metaCapi.js';
import { sessionOf, markSession } from '../services/visits.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (v, max = 5000) => String(v ?? '').trim().slice(0, max);

/* ---------------- contact form ---------------- */
export const contact = asyncHandler(async (req, res) => {
  const data = { name: clean(req.body.name, 200), email: clean(req.body.email, 200), phone: clean(req.body.phone, 50), message: clean(req.body.message) };
  if (!EMAIL.test(data.email)) throw new ApiError(400, 'Email is invalid.', { email: 'Email is invalid.' });
  const enquiry = await Enquiry.create({ ...data, source: clean(req.body.source || 'contact', 50), page: clean(req.body.page, 200), ip: req.ip });
  const mail = mailTemplates.enquiry(enquiry);
  sendMail({ ...mail, toAdmin: true, replyTo: enquiry.email });
  res.status(201).json({ ok: true });
});

/* ---------------- checkout ---------------- */

/* Prices always come from the database, never from the browser. */
async function priceItems(items) {
  if (!Array.isArray(items) || !items.length) throw new ApiError(400, 'Your cart is empty');
  const lines = [];
  for (const item of items.slice(0, 50)) {
    const product = await Product.findOne({ $or: [{ variantId: String(item.variantId) }, { legacyId: String(item.productId) }], status: 'active' });
    if (!product || !product.available) throw new ApiError(400, `${item.title || 'A product'} is no longer available`);
    const quantity = Math.min(100, Math.max(1, parseInt(item.quantity, 10) || 1));
    lines.push({ productId: String(product._id), variantId: product.variantId, title: product.title, quantity, price: product.price });
  }
  return lines;
}

async function discountFor(code, subtotal) {
  if (!code) return { amount: 0 };
  const discount = await Discount.findOne({ code: String(code).toUpperCase().trim() });
  if (!discount) return { error: 'Enter a valid discount code' };
  return { ...discount.amountFor(subtotal), discount };
}

export const checkDiscount = asyncHandler(async (req, res) => {
  const lines = await priceItems(req.body.items);
  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const result = await discountFor(req.body.code, subtotal);
  if (result.error) return res.json({ ok: false, message: result.error });
  res.json({ ok: true, code: result.discount.code, amount: result.amount });
});

async function nextOrderNumber() {
  const s = await Setting.findOneAndUpdate({ key: 'site' }, { $inc: { 'checkout.nextOrderNumber': 1 } }, { returnDocument: 'before', upsert: true });
  return `${s?.checkout?.orderPrefix || 'AG'}${s?.checkout?.nextOrderNumber || 1001}`;
}

/* Form answers sent with an order: [{ label, value }], kept short and plain. */
function cleanDetails(details) {
  if (!Array.isArray(details)) return [];
  return details.slice(0, 40)
    .map((d) => ({ label: clean(d?.label, 200), value: clean(d?.value, 3000) }))
    .filter((d) => d.label && d.value);
}

export const createOrder = asyncHandler(async (req, res) => {
  const email = clean(req.body.email, 200).toLowerCase();
  if (!EMAIL.test(email)) throw new ApiError(400, 'Enter a valid email', { email: 'Enter a valid email' });
  if (!env.testPayments) await razorpayConfig(); // payments must be set up before an order is saved
  const lines = await priceItems(req.body.items);
  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const disc = await discountFor(req.body.discountCode, subtotal);
  if (disc.error) throw new ApiError(400, disc.error, { discountCode: disc.error });
  const total = subtotal - (disc.amount || 0);
  if (total < 100) throw new ApiError(400, 'Order total is too low for online payment');

  const a = req.body.billingAddress || {};
  const order = await Order.create({
    number: await nextOrderNumber(),
    email,
    phone: clean(req.body.phone, 50),
    billingAddress: { country: clean(a.country, 5), firstName: clean(a.firstName, 100), lastName: clean(a.lastName, 100), address: clean(a.address, 300), city: clean(a.city, 100), state: clean(a.state, 60), pin: clean(a.pin, 12) },
    items: lines,
    subtotal,
    discountCode: disc.discount?.code,
    discountAmount: disc.amount || 0,
    total,
    details: cleanDetails(req.body.details),
    source: req.body.source === 'song-form' ? 'song-form' : 'checkout',
    ...sourceFromRequest(req), // which ad the customer came from + browser ids for Meta's Conversions API
    sessionId: sessionOf(req),
    ...(env.testPayments && { payment: { provider: 'test' }, notes: 'TEST ORDER: made with the fake test payment, no money was received.' }),
  });

  markSession(order.sessionId, 'startedPayment');

  if (env.testPayments) {
    // the site shows its own fake payment window and then calls /checkout/test-pay
    return res.status(201).json({ orderId: String(order._id), number: order.number, testPayment: true, amount: total, currency: 'INR' });
  }

  let rzp, keyId;
  try {
    ({ order: rzp, keyId } = await createRazorpayOrder({ amount: total, receipt: order.number, notes: { orderId: String(order._id), email } }));
  } catch (error) {
    await order.deleteOne(); // no half-created orders in the admin
    throw error;
  }
  order.payment.razorpayOrderId = rzp.id;
  await order.save();
  res.status(201).json({ orderId: String(order._id), number: order.number, razorpayOrderId: rzp.id, razorpayKeyId: keyId, amount: total, currency: 'INR' });
});

async function markPaid(order, payment) {
  if (['paid', 'processing', 'delivered'].includes(order.status)) return order;
  order.status = 'paid';
  Object.assign(order.payment, payment, { paidAt: new Date() });
  await order.save();
  if (order.discountCode) await Discount.updateOne({ code: order.discountCode }, { $inc: { used: 1 } });
  const { general } = await getSettings();
  sendMail({ to: order.email, ...mailTemplates.orderPaidCustomer(order, general.siteName) });
  sendMail({ toAdmin: true, ...mailTemplates.orderPaidAdmin(order) });
  markSession(order.sessionId, 'converted');
  sendPurchase(order); // Meta Conversions API, in the background (never delays or breaks the payment)
  return order;
}

/* Thank-you page address. Value and items let the page send the Meta Pixel / GA "Purchase" event (amounts in rupees). */
function thankYouUrl(order) {
  const q = new URLSearchParams({
    order: order.number,
    value: (order.total / 100).toFixed(2),
    currency: 'INR',
    items: order.items.map((l) => `${l.variantId}:${l.quantity}`).join(','),
  });
  return `/pages/thank-you?${q}`;
}

export const verifyPayment = asyncHandler(async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  const order = await Order.findById(orderId);
  if (!order || order.payment.razorpayOrderId !== razorpay_order_id) throw new ApiError(400, 'Order not found');
  if (!(await verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }))) {
    order.status = 'failed';
    await order.save();
    throw new ApiError(400, 'Payment could not be verified');
  }
  await markPaid(order, { razorpayPaymentId: razorpay_payment_id, razorpaySignature: razorpay_signature });
  res.json({ ok: true, number: order.number, redirectUrl: thankYouUrl(order) });
});

/* Test mode only (TEST_PAYMENTS=true, never in production): the fake payment window's answer. */
export const testPay = asyncHandler(async (req, res) => {
  if (!env.testPayments) throw new ApiError(404, 'Not found');
  const { orderId, outcome } = req.body || {};
  const order = await Order.findById(orderId).catch(() => null);
  if (!order || order.payment.provider !== 'test') throw new ApiError(400, 'Order not found');
  if (outcome !== 'success') {
    if (order.status === 'pending') { order.status = 'failed'; await order.save(); }
    throw new ApiError(402, 'Test payment failed (you chose "Fail payment"). You can try again.');
  }
  await markPaid(order, { razorpayPaymentId: `test_${Date.now()}`, method: 'test' });
  res.json({ ok: true, number: order.number, redirectUrl: thankYouUrl(order) });
});

/* Razorpay → server: marks orders paid even if the customer closed the browser. Needs the raw body. */
export const razorpayWebhook = asyncHandler(async (req, res) => {
  if (!(await verifyWebhookSignature(req.body, req.headers['x-razorpay-signature']))) throw new ApiError(400, 'Bad signature');
  const event = JSON.parse(req.body.toString('utf8'));
  const payment = event.payload?.payment?.entity;
  if (payment?.order_id) {
    const order = await Order.findOne({ 'payment.razorpayOrderId': payment.order_id });
    if (order && (event.event === 'payment.captured' || event.event === 'order.paid')) await markPaid(order, { razorpayPaymentId: payment.id, method: payment.method });
    if (order && event.event === 'payment.failed' && order.status === 'pending') { order.status = 'failed'; await order.save(); }
  }
  res.json({ ok: true });
});

/* ---------------- site content (read by the website) ---------------- */

/* Changed sections and SEO of one page: { meta, sections: { key: { markup, styles, scripts, visible } } } */
export const pageContent = asyncHandler(async (req, res) => {
  const page = await Page.findOne({ pageId: req.params.pageId }).lean();
  if (!page) throw new ApiError(404, 'Page not found');
  const sections = {};
  for (const s of page.sections) {
    if (s.edited || s.markup !== s.originalMarkup || !s.visible) {
      sections[s.key] = { markup: s.markup, styles: s.styles, scripts: s.scripts, visible: s.visible };
    }
  }
  res.set('Cache-Control', 'no-cache');
  res.json({ meta: { title: page.metaTitle, description: page.metaDescription, ogImage: page.ogImage }, sections });
});

export const listProducts = asyncHandler(async (_req, res) => {
  res.json({ items: await Product.find({ status: 'active' }).select('-description -oldSlugs').sort({ createdAt: -1 }).lean() });
});

export const productBySlug = asyncHandler(async (req, res) => {
  const slug = req.params.slug.toLowerCase();
  const product = await Product.findOne({ $or: [{ slug }, { oldSlugs: slug }], status: 'active' }).lean();
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ ...product, redirect: product.slug !== slug ? `/products/${product.slug}` : undefined });
});

export const listNews = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const where = { status: 'published', publishedAt: { $lte: new Date() } };
  const [items, total] = await Promise.all([
    News.find(where).select('title slug excerpt coverImage publishedAt author tags').sort({ publishedAt: -1 }).skip((page - 1) * 12).limit(12).lean(),
    News.countDocuments(where),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / 12)) });
});

export const newsBySlug = asyncHandler(async (req, res) => {
  const slug = req.params.slug.toLowerCase();
  const post = await News.findOne({ $or: [{ slug }, { oldSlugs: slug }], status: 'published' }).lean();
  if (!post) throw new ApiError(404, 'Article not found');
  res.json({ ...post, redirect: post.slug !== slug ? `/blogs/news/${post.slug}` : undefined });
});

/*
 * "Someone just ordered" popups on the song page: recent PAID song-form orders, first name only
 * (+ who the song is for and the occasion). Same shape the page script expects.
 */
let liveCache = { at: 0, data: null };
export const liveOrders = asyncHandler(async (_req, res) => {
  if (!liveCache.data || Date.now() - liveCache.at > 60000) {
    const since = new Date(Date.now() - 3 * 3600000);
    const orders = await Order.find({ source: 'song-form', status: { $in: ['paid', 'processing', 'delivered'] }, 'payment.paidAt': { $gte: since } })
      .sort({ 'payment.paidAt': -1 }).limit(30).select('billingAddress.firstName billingAddress.city billingAddress.state details payment.paidAt').lean();
    // form answer without emoji ("My Girlfriend ❤️" → "My Girlfriend"); the page adds its own icons
    const answer = (o, start) => (o.details?.find((d) => d.label.toLowerCase().startsWith(start))?.value || '').replace(/[^\p{L}\p{N}\s()'/&.-]/gu, '').trim();
    const recent = orders.map((o) => ({
      n: (o.billingAddress?.firstName || 'Someone').split(' ')[0].slice(0, 20),
      p: o.billingAddress?.city || o.billingAddress?.state || '', // the song form asks only PIN code + state
      r: answer(o, "who's this").replace(/^my\s+/i, ''),
      o: answer(o, "what's the occasion"),
      t: new Date(o.payment.paidAt).getTime(),
    }));
    liveCache = { at: Date.now(), data: { ok: true, recent } };
  }
  res.set('Cache-Control', 'public, max-age=60').json(liveCache.data);
});

export const health = (_req, res) => res.json({ ok: true, env: env.nodeEnv });

/* Data for one website address (used by the Vite dev server to build pages like production does). */
export const bootstrap = asyncHandler(async (req, res) => {
  const resolved = await resolvePath(String(req.query.path || '/'), req.query);
  if (resolved.redirect || resolved.pageId === 'admin') return res.json(resolved);
  const code = await customCode();
  if (resolved.plain) return res.json({ ...resolved, code });
  res.json({ ...resolved, product: undefined, article: undefined, newsPage: undefined, data: await siteData(resolved), code });
});
