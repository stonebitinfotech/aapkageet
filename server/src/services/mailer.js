import nodemailer from 'nodemailer';
import { getSettings } from '../models/Setting.js';
import { decrypt } from '../utils/secrets.js';
import { ApiError } from '../utils/http.js';

/* SMTP details come from Admin → Settings → Email (password stored encrypted). */
async function transport() {
  const { email, general } = await getSettings();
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
  };
}

const escape = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* Sends an email; returns false (and logs) instead of throwing, so a mail problem never loses a form or order. */
export async function sendMail({ to, subject, html, replyTo, toAdmin = false }) {
  try {
    const t = await transport();
    if (!t) return false;
    await t.transporter.sendMail({ from: t.from, to: toAdmin ? t.admin : to, subject, html, replyTo });
    return true;
  } catch (error) {
    console.error('Email failed:', error.message);
    return false;
  }
}

export async function testMail(to) {
  const t = await transport();
  if (!t) throw new ApiError(400, 'Fill in the SMTP settings (host and username) and save first');
  try {
    await t.transporter.sendMail({ from: t.from, to, subject: 'Test email from your admin panel', html: '<p>Email settings work ✔</p>' });
  } catch (error) {
    throw new ApiError(400, `Email could not be sent: ${error.message}`);
  }
}

/* answers from the product page form, as a small table */
const detailsHtml = (o, title) => (o.details?.length
  ? `<h3>${title}</h3><table cellpadding="6" style="border-collapse:collapse">${o.details
    .map((d) => `<tr><td style="color:#6b5a62;vertical-align:top">${escape(d.label)}</td><td><b>${escape(d.value).replace(/\n/g, '<br>')}</b></td></tr>`).join('')}</table>`
  : '');

export const mailTemplates = {
  enquiry: (e) => ({
    subject: `New enquiry from ${e.name || e.email}`,
    html: `<h2>New contact form message</h2><p><b>Name:</b> ${escape(e.name)}<br><b>Email:</b> ${escape(e.email)}<br><b>Phone:</b> ${escape(e.phone)}</p><p>${escape(e.message).replace(/\n/g, '<br>')}</p>`,
  }),
  orderPaidCustomer: (o, siteName) => ({
    subject: `Order ${o.number} confirmed – ${siteName}`,
    html: `<h2>Thank you for your order!</h2><p>Order <b>${escape(o.number)}</b> is paid and being prepared.</p><ul>${o.items
      .map((i) => `<li>${escape(i.title)} × ${i.quantity}</li>`).join('')}</ul><p><b>Total: ₹${(o.total / 100).toFixed(2)}</b></p>${detailsHtml(o, 'Your song details')}`,
  }),
  orderPaidAdmin: (o) => ({
    subject: `New paid order ${o.number} – ₹${(o.total / 100).toFixed(2)}`,
    html: `<h2>New order ${escape(o.number)}</h2><p>${escape(o.email)}${o.phone ? ` · ${escape(o.phone)}` : ''}</p><ul>${o.items
      .map((i) => `<li>${escape(i.title)} × ${i.quantity}</li>`).join('')}</ul>${detailsHtml(o, 'Form answers')}`,
  }),
};
