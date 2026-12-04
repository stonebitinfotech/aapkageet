import { getSettings } from '../models/Setting.js';
import { logActivity } from '../models/Activity.js';
import { encrypt, mask, decrypt } from '../utils/secrets.js';
import { asyncHandler } from '../utils/http.js';
import { testMail } from '../services/mailer.js';
import { sendTestEvent } from '../services/metaCapi.js';
import { ApiError } from '../utils/http.js';

const SECRET_FIELDS = [['payments', 'razorpayKeySecret'], ['payments', 'razorpayWebhookSecret'], ['email', 'password'], ['tracking', 'metaCapiToken']];
const GROUPS = ['general', 'branding', 'seo', 'social', 'payments', 'email', 'scripts', 'tracking', 'checkout'];

/* Settings for the admin panel: secrets shown masked, never sent back in full. */
function forAdmin(doc) {
  const out = doc.toObject();
  for (const [group, field] of SECRET_FIELDS) {
    out[group] = out[group] || {}; // a group added after the settings were first saved
    out[group][field] = mask(decrypt(out[group][field]));
  }
  return out;
}

export const getAdminSettings = asyncHandler(async (_req, res) => res.json(forAdmin(await getSettings())));

export const updateSettings = asyncHandler(async (req, res) => {
  const doc = await getSettings();
  for (const group of GROUPS) {
    const incoming = req.body?.[group];
    if (!incoming || typeof incoming !== 'object') continue;
    for (const [field, value] of Object.entries(incoming)) {
      const secret = SECRET_FIELDS.some(([g, f]) => g === group && f === field);
      if (secret) {
        if (typeof value === 'string' && value.startsWith('••••')) continue; // unchanged masked value
        doc.set(`${group}.${field}`, encrypt(value));
      } else {
        doc.set(`${group}.${field}`, value);
      }
    }
  }
  await doc.save();
  logActivity(req, 'updated', 'settings', doc._id, Object.keys(req.body || {}).join(', '));
  res.json(forAdmin(doc));
});

export const sendTestEmail = asyncHandler(async (req, res) => {
  res.json({ ok: true, ...(await testMail(req.body?.to || req.user.email)) });
});

/* Ads tracking tab: checks the Pixel id + access token by sending one test event to Meta. */
export const sendMetaTestEvent = asyncHandler(async (_req, res) => {
  try { res.json({ ok: true, ...(await sendTestEvent()) }); } catch (error) { throw new ApiError(400, error.message); }
});

/* Settings the website itself may read (no secrets). */
export const publicSettings = asyncHandler(async (_req, res) => {
  const s = await getSettings();
  res.json({
    general: s.general,
    branding: s.branding,
    social: s.social,
    payments: { enabled: s.payments.enabled, razorpayKeyId: s.payments.razorpayKeyId },
  });
});
