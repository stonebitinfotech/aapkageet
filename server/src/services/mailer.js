import nodemailer from 'nodemailer';
import { getSettings } from '../models/Setting.js';
import { Order } from '../models/Order.js';
import { decrypt } from '../utils/secrets.js';
import { ApiError } from '../utils/http.js';
import { env } from '../config/env.js';

/* SMTP details come from Admin → Settings → Email (password stored encrypted). */
async function transport() {
  const settings = await getSettings();
  const { email, general } = settings;
  if (!email.host || !email.user) return null;
  const transporter = nodemailer.createTransport({
    host: email.host,
    port: email.port,
    secure: email.secure,
    auth: { user: email.user, pass: decrypt(email.password) },
  });
  return {
    transporter,
    from: `"${email.fromName || general.siteName}" <${email.fromEmail || email.user}>`,
    admin: email.adminNotifyEmail || general.supportEmail,
    brand: brandFrom(settings),
  };
}

/* ---------- email layout ---------- */

const C = { deep: '#4a1f33', accent: '#7a2645', gold: '#ffd23f', ink: '#1c1218', muted: '#6b5a62', faint: '#9a8a92', line: '#eee3e8', bg: '#faf6f8', blush: '#f6ecf0' };
const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const escape = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const text = (s) => escape(s).replace(/\n/g, '<br>');
const rupees = (paise) => `₹${(Number(paise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const istDate = (d) => (d ? new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');
const absUrl = (u) => (!u ? '' : /^https?:\/\//.test(u) ? u : `${env.siteUrl}${u.startsWith('/') ? '' : '/'}${u}`);

function brandFrom({ general = {}, branding = {} }) {
  const logo = branding.logo || branding.checkoutLogo;
  return {
    siteName: general.siteName || 'aapkageet.in',
    siteUrl: env.siteUrl,
    // header is white, so the normal (dark text) logo; Gmail and Outlook don't show SVG, so then the site's PNG logo
    logo: absUrl(logo && !/\.svg($|\?)/i.test(logo) ? logo : '/assets/images/aapkageet_logo-w600.png'),
    supportEmail: general.supportEmail,
    supportPhone: general.supportPhone,
    whatsapp: general.whatsapp,
  };
}

const button = (href, label) => `
  <table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:8px auto 4px"><tr>
    <td style="border-radius:999px;background:${C.accent}">
      <a href="${escape(href)}" style="display:inline-block;padding:12px 26px;${FONT};font-size:15px;font-weight:600;color:#fff;text-decoration:none;border-radius:999px">${escape(label)}</a>
    </td></tr></table>`;

const heading = (title) => `<h2 style="margin:28px 0 10px;${FONT};font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:${C.faint};font-weight:700">${escape(title)}</h2>`;

/* two-column "label: value" rows; value is already HTML */
const facts = (rows) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${FONT};font-size:14px;border:1px solid ${C.line};border-radius:10px;border-collapse:separate">
    ${rows.filter(([, v]) => v).map(([k, v], i) => `<tr>
      <td style="padding:10px 14px;color:${C.muted};width:38%;vertical-align:top;${i ? `border-top:1px solid ${C.line};` : ''}">${escape(k)}</td>
      <td style="padding:10px 14px;color:${C.ink};font-weight:600;vertical-align:top;${i ? `border-top:1px solid ${C.line};` : ''}">${v}</td>
    </tr>`).join('')}
  </table>`;

/* how the finished song reaches the customer */
const deliveryNote = (o) => `
  <div style="margin-top:24px;padding:16px 18px;background:${C.blush};border-left:4px solid ${C.accent};border-radius:10px;${FONT};font-size:15px;line-height:1.55;color:${C.ink}">
    🎵 We will keep you updated on <b>WhatsApp</b>${o.phone ? ` (<b>${escape(o.phone)}</b>)` : ''} or <b>email</b> (<b>${escape(o.email)}</b>) and send you the song there as soon as it's ready.
  </div>`;

const notice = (html) => `<div style="margin:0 0 20px;padding:12px 16px;background:#fff4d6;border:1px solid #f3dc94;border-radius:10px;${FONT};font-size:13px;color:#6a5200">${html}</div>`;

export function layout(brand, { preheader = '', body }) {
  const logo = brand.logo
    ? `<img src="${escape(brand.logo)}" alt="${escape(brand.siteName)}" height="64" style="display:block;margin:0 auto;height:64px;width:auto;max-width:260px;border:0">`
    : `<span style="${FONT};font-size:24px;font-weight:800;color:${C.deep};letter-spacing:-.01em">${escape(brand.siteName)}</span>`;
  const contact = [
    brand.supportEmail && `<a href="mailto:${escape(brand.supportEmail)}" style="color:${C.muted}">${escape(brand.supportEmail)}</a>`,
    brand.supportPhone && escape(brand.supportPhone),
  ].filter(Boolean).join(' · ');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:${C.bg}">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0">${escape(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.bg}"><tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#fff;border-radius:16px;overflow:hidden;border:1px solid ${C.line}">
      <tr><td align="center" style="background:#fff;padding:22px 28px 18px">
        <a href="${escape(brand.siteUrl)}" style="text-decoration:none">${logo}</a>
      </td></tr>
      <tr><td style="height:4px;background:${C.deep};line-height:4px;font-size:0">&nbsp;</td></tr>
      <tr><td style="height:3px;background:${C.gold};line-height:3px;font-size:0">&nbsp;</td></tr>
      <tr><td style="padding:28px;${FONT};font-size:15px;line-height:1.55;color:${C.ink}">${body}</td></tr>
      <tr><td style="padding:18px 28px;background:${C.blush};${FONT};font-size:12px;line-height:1.6;color:${C.muted};text-align:center">
        <a href="${escape(brand.siteUrl)}" style="color:${C.accent};font-weight:700;text-decoration:none">${escape(brand.siteName)}</a>${contact ? `<br>${contact}` : ''}
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

/* ---------- sending ---------- */

/* Sends an email; returns false (and logs) instead of throwing, so a mail problem never loses a form or order. */
export async function sendMail({ to, subject, html, preheader, replyTo, toAdmin = false }) {
  try {
    const t = await transport();
    if (!t) return false;
    await t.transporter.sendMail({ from: t.from, to: toAdmin ? t.admin : to, subject, html: layout(t.brand, { preheader, body: html }), replyTo });
    return true;
  } catch (error) {
    console.error('Email failed:', error.message);
    return false;
  }
}

/* Admin → Settings → Email → "Send test": sends the newest order's "new order" alert (paid ones first),
   so you see exactly what a real notification looks like. No orders yet → a plain test message. */
export async function testMail(to) {
  const t = await transport();
  if (!t) throw new ApiError(400, 'Fill in the SMTP settings (host and username) and save first');
  const order = await Order.findOne({ status: { $in: ['paid', 'processing', 'delivered'] } }).sort({ createdAt: -1 })
    || await Order.findOne().sort({ createdAt: -1 });
  let mail = { subject: 'Test email from your admin panel', html: '<p style="margin:0">Email settings work ✔</p><p style="color:#6b5a62">No orders yet, so there is no order alert to preview.</p>' };
  if (order) {
    const alert = mailTemplates.orderPaidAdmin(order);
    mail = {
      subject: `[TEST] ${alert.subject}`,
      preheader: alert.preheader,
      html: notice(`<b>Test email</b>: your latest order's notification (${escape(order.status)}), re-sent from Settings. Email settings work ✔`) + alert.html,
    };
  }
  try {
    await t.transporter.sendMail({ from: t.from, to, replyTo: mail.replyTo, subject: mail.subject, html: layout(t.brand, { preheader: mail.preheader, body: mail.html }) });
  } catch (error) {
    throw new ApiError(400, `Email could not be sent: ${error.message}`);
  }
  return { orderNumber: order?.number || null };
}

/* ---------- templates (body only; sendMail adds the header and footer) ---------- */

const customerName = (o) => [o.billingAddress?.firstName, o.billingAddress?.lastName].filter(Boolean).join(' ');
const recipient = (o) => o.details?.find((d) => /call them|name/i.test(d.label))?.value;

function itemsTable(o) {
  const row = (left, right, style = '') => `<tr>
    <td style="padding:8px 0;${style}">${left}</td>
    <td align="right" style="padding:8px 0;white-space:nowrap;${style}">${right}</td></tr>`;
  const items = (o.items || []).map((i) => row(
    `<b>${escape(i.title)}</b><span style="color:${C.muted}"> × ${i.quantity}</span>`,
    rupees((i.price || 0) * (i.quantity || 1)),
    `border-bottom:1px solid ${C.line}`,
  )).join('');
  const discount = o.discountAmount
    ? row(`<span style="color:${C.muted}">Discount${o.discountCode ? ` (${escape(o.discountCode)})` : ''}</span>`, `<span style="color:#1f7a4d">−${rupees(o.discountAmount)}</span>`)
    : '';
  const subtotal = o.discountAmount ? row(`<span style="color:${C.muted}">Subtotal</span>`, rupees(o.subtotal)) : '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${FONT};font-size:14px;color:${C.ink}">
    ${items}${subtotal}${discount}
    ${row('<b style="font-size:16px">Total paid</b>', `<b style="font-size:16px">${rupees(o.total)}</b>`, `border-top:2px solid ${C.ink}`)}
  </table>`;
}

/* answers from the product page form: label on top, answer below (long stories read well on phones) */
const detailsBlock = (o, title) => (o.details?.length ? `${heading(title)}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${FONT};background:${C.bg};border-radius:10px">
    ${o.details.map((d, i) => `<tr><td style="padding:12px 16px;${i ? `border-top:1px solid ${C.line};` : ''}">
      <div style="font-size:12px;color:${C.muted};margin-bottom:3px">${escape(d.label)}</div>
      <div style="font-size:15px;color:${C.ink};font-weight:600;line-height:1.5">${text(d.value)}</div>
    </td></tr>`).join('')}
  </table>` : '');

function attributionText(o) {
  const a = o.attribution || {};
  if (!a.source && !a.campaign && !a.fbclid && !a.gclid) return '';
  const source = a.source || (a.fbclid ? 'facebook' : a.gclid ? 'google' : '');
  return escape([source, a.medium, a.campaign].filter(Boolean).join(' / '));
}

export const mailTemplates = {
  enquiry: (e) => ({
    subject: `New enquiry from ${e.name || e.email}`,
    preheader: String(e.message || '').slice(0, 120),
    html: `
      <h1 style="margin:0 0 4px;font-size:22px;color:${C.deep}">New enquiry 💌</h1>
      <p style="margin:0 0 20px;color:${C.muted};font-size:14px">${escape(istDate(e.createdAt || new Date()))}${e.source ? ` · ${escape(e.source)} form` : ''}</p>
      ${facts([
        ['Name', escape(e.name)],
        ['Email', e.email && `<a href="mailto:${escape(e.email)}" style="color:${C.accent}">${escape(e.email)}</a>`],
        ['Phone', e.phone && `<a href="tel:${escape(e.phone)}" style="color:${C.accent}">${escape(e.phone)}</a>`],
      ])}
      ${e.message ? `${heading('Message')}<div style="padding:14px 16px;background:${C.bg};border-radius:10px;font-size:15px">${text(e.message)}</div>` : ''}
      <div style="margin-top:24px;text-align:center">${button(`mailto:${e.email}`, 'Reply to customer')}</div>`,
  }),

  orderPaidCustomer: (o, siteName) => ({
    subject: `Order ${o.number} confirmed – ${siteName}`,
    preheader: `Thank you! We've received your order ${o.number} and started working on your song.`,
    html: `
      <h1 style="margin:0 0 8px;font-size:24px;color:${C.deep}">Thank you${customerName(o) ? `, ${escape(o.billingAddress.firstName)}` : ''}! 🎶</h1>
      <p style="margin:0 0 20px">Your payment was successful and order <b>${escape(o.number)}</b> is confirmed. Our team has started working on your personalised song.</p>
      ${facts([
        ['Order number', escape(o.number)],
        ['Order date', escape(istDate(o.payment?.paidAt || o.createdAt))],
        ['Amount paid', rupees(o.total)],
      ])}
      ${heading('Your order')}${itemsTable(o)}
      ${detailsBlock(o, 'Your song details')}
      ${deliveryNote(o)}
      <p style="margin:16px 0 0;color:${C.muted};font-size:14px">Want to change something? Just reply to this email with your order number.</p>`,
  }),

  orderPaidAdmin: (o) => {
    const name = customerName(o);
    const forWho = recipient(o);
    const phoneDigits = String(o.phone || '').replace(/\D/g, '');
    const addr = o.billingAddress || {};
    const address = [addr.address, addr.city, addr.state, addr.pin, addr.country].filter(Boolean).join(', ');
    return {
      subject: `New paid order ${o.number} – ${rupees(o.total).replace(/\.00$/, '')}${forWho ? ` – for ${forWho}` : ''}`,
      preheader: [rupees(o.total), o.items?.[0]?.title, forWho && `for ${forWho}`, o.email].filter(Boolean).join(' · '),
      html: `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
          <td style="${FONT}">
            <div style="font-size:13px;color:${C.muted}">New paid order 🎉</div>
            <div style="font-size:26px;font-weight:800;color:${C.deep};line-height:1.2">${escape(o.number)}</div>
          </td>
          <td align="right" style="${FONT};vertical-align:bottom">
            <div style="font-size:26px;font-weight:800;color:${C.ink};white-space:nowrap">${rupees(o.total)}</div>
          </td>
        </tr></table>
        <div style="height:16px"></div>
        ${facts([
          ['Paid on', escape(istDate(o.payment?.paidAt || o.createdAt))],
          ['Payment', escape([o.payment?.provider === 'test' ? 'TEST payment (no money)' : 'Razorpay', o.payment?.method, o.payment?.razorpayPaymentId].filter(Boolean).join(' · '))],
          ['Came from', attributionText(o)],
        ])}
        ${heading('Customer')}
        ${facts([
          ['Name', escape(name)],
          ['Email', `<a href="mailto:${escape(o.email)}" style="color:${C.accent}">${escape(o.email)}</a>`],
          ['Phone', o.phone && `<a href="tel:${escape(o.phone)}" style="color:${C.accent}">${escape(o.phone)}</a>${phoneDigits ? ` &nbsp;·&nbsp; <a href="https://wa.me/${phoneDigits}" style="color:#1f7a4d">WhatsApp</a>` : ''}`],
          ['Address', escape(address)],
        ])}
        ${heading('Order')}${itemsTable(o)}
        ${detailsBlock(o, 'Song details')}
        ${o.notes ? `${heading('Notes')}<div style="padding:12px 16px;background:${C.bg};border-radius:10px;font-size:14px">${text(o.notes)}</div>` : ''}
        ${deliveryNote(o)}`,
    };
  },
};
