import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { getSettings } from '../models/Setting.js';
import { decrypt } from '../utils/secrets.js';
import { ApiError } from '../utils/http.js';

/* Razorpay keys come from Admin → Settings → Payments (secret stored encrypted). */
export async function razorpayConfig() {
  const { payments } = await getSettings();
  const keyId = payments.razorpayKeyId;
  const keySecret = decrypt(payments.razorpayKeySecret);
  if (!payments.enabled || !keyId || !keySecret) throw new ApiError(503, 'Payments are not set up yet');
  return { keyId, keySecret, webhookSecret: decrypt(payments.razorpayWebhookSecret) };
}

export async function createRazorpayOrder({ amount, currency = 'INR', receipt, notes }) {
  const { keyId, keySecret } = await razorpayConfig();
  const client = new Razorpay({ key_id: keyId, key_secret: keySecret });
  try {
    const order = await client.orders.create({ amount, currency, receipt, notes });
    return { order, keyId };
  } catch (error) {
    console.error('Razorpay:', error?.error || error);
    throw new ApiError(502, `Payment could not be started: ${error?.error?.description || 'payment provider error'}`);
  }
}

const safeEqual = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

/* Checkout success: signature = HMAC_SHA256(order_id|payment_id, key_secret) */
export async function verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const { keySecret } = await razorpayConfig();
  const expected = crypto.createHmac('sha256', keySecret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
  return safeEqual(expected, String(razorpay_signature || ''));
}

/* Webhook: signature = HMAC_SHA256(raw body, webhook_secret) */
export async function verifyWebhookSignature(rawBody, signature) {
  const { webhookSecret } = await razorpayConfig();
  if (!webhookSecret) return false;
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  return safeEqual(expected, String(signature || ''));
}
