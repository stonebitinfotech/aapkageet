import crypto from 'node:crypto';
import { getSettings } from '../models/Setting.js';
import { decrypt } from '../utils/secrets.js';
import { customCode } from './site.js';
import { env } from '../config/env.js';

/*
 * Meta Conversions API: the server tells Meta about every paid order itself.
 * The browser Pixel misses sales (ad blockers, iPhone tracking protection, customer closing the page before
 * the thank-you page loads, payment confirmed only by Razorpay's webhook). Both send the same event id
 * ("purchase-AG1234"), so when both arrive Meta counts the sale once.
 * Set up in Admin → Settings → Ads tracking (Pixel ID + access token from Events Manager).
 */

const GRAPH = 'https://graph.facebook.com/v25.0';
const sha = (v) => (v ? crypto.createHash('sha256').update(String(v).trim().toLowerCase()).digest('hex') : undefined);
const list = (v) => (v ? [v] : undefined);

/* Pixel id: the one in Settings → Ads tracking, else the one in the pasted Pixel code (fbq('init', '…')). */
async function pixelId(tracking) {
  if (tracking?.metaPixelId) return String(tracking.metaPixelId).replace(/\D/g, '');
  const code = await customCode();
  const all = [code?.head, code?.bodyStart, code?.footer].join('\n');
  return all.match(/fbq\(\s*['"]init['"]\s*,\s*['"](\d+)['"]/)?.[1] || '';
}

export async function metaConfig() {
  const { tracking } = await getSettings();
  return { pixel: await pixelId(tracking), token: decrypt(tracking?.metaCapiToken), testCode: String(tracking?.metaTestEventCode || '').trim() };
}

/* Indian mobile numbers are saved without +91: Meta wants the country code, digits only. */
function phoneDigits(phone) {
  let d = String(phone || '').replace(/\D/g, '').replace(/^0+/, '');
  if (d.length === 10) d = `91${d}`;
  return d.length >= 11 ? d : '';
}

async function send(config, events) {
  const body = { data: events, ...(config.testCode && { test_event_code: config.testCode }) };
  const response = await fetch(`${GRAPH}/${config.pixel}/events?access_token=${encodeURIComponent(config.token)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.error?.error_user_msg || result?.error?.message || `Meta answered ${response.status}`);
  return result;
}

export function purchaseEvent(order) {
  const a = order.billingAddress || {};
  const t = order.tracking || {};
  return {
    event_name: 'Purchase',
    event_time: Math.floor((order.payment?.paidAt || new Date()).getTime() / 1000),
    event_id: `purchase-${order.number}`, // same id as the browser Pixel's Purchase (pages/thank-you/entry.jsx)
    action_source: 'website',
    event_source_url: `${env.siteUrl}${order.attribution?.landingPage || '/'}`,
    user_data: {
      em: list(sha(order.email)),
      ph: list(sha(phoneDigits(order.phone))),
      fn: list(sha(a.firstName)),
      ln: list(sha(a.lastName)),
      ct: list(sha(a.city?.replace(/\s+/g, ''))),
      zp: list(sha(a.pin?.replace(/\s+/g, ''))),
      country: list(sha(a.country || 'in')),
      external_id: list(sha(order.email)),
      client_ip_address: t.ip,
      client_user_agent: t.userAgent,
      fbc: t.fbc,
      fbp: t.fbp,
    },
    custom_data: {
      currency: order.currency || 'INR',
      value: Number((order.total / 100).toFixed(2)),
      order_id: order.number,
      content_type: 'product',
      content_ids: order.items.map((l) => String(l.variantId)),
      contents: order.items.map((l) => ({ id: String(l.variantId), quantity: l.quantity, item_price: l.price / 100 })),
      num_items: order.items.reduce((n, l) => n + l.quantity, 0),
    },
  };
}

/* Sends the paid order's Purchase once. Never throws: the result is noted on the order (shown in the admin). */
export async function sendPurchase(order) {
  try {
    if (order.metaCapi?.sentAt) return;
    const config = await metaConfig();
    if (!config.pixel || !config.token) return; // not set up
    if (order.payment?.provider === 'test' && !config.testCode) return; // fake test payments never count as sales
    await send(config, [purchaseEvent(order)]);
    order.metaCapi = { sentAt: new Date(), error: undefined };
  } catch (error) {
    order.metaCapi = { error: String(error.message || error).slice(0, 500) };
    console.error(`Meta Conversions API (order ${order.number}):`, error.message || error);
  }
  await order.save().catch(() => {});
}

/* Admin → Settings → Ads tracking → "Send test event": shows up in Events Manager → Test events. */
export async function sendTestEvent() {
  const config = await metaConfig();
  if (!config.pixel) throw new Error('Enter the Pixel ID (or paste the Pixel code in Custom code) first.');
  if (!config.token) throw new Error('Enter the Conversions API access token first.');
  if (!config.testCode) throw new Error('Enter the Test event code (Events Manager → Test events) first, so this test is not counted as a real visit.');
  await send(config, [{
    event_name: 'PageView',
    event_time: Math.floor(Date.now() / 1000),
    event_id: `test-${Date.now()}`,
    action_source: 'website',
    event_source_url: `${env.siteUrl}/`,
    user_data: { external_id: [sha('admin-test')], client_user_agent: 'aapkageet-admin-test' },
  }]);
  return { pixel: config.pixel };
}
