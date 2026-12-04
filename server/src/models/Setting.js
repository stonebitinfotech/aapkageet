import mongoose from 'mongoose';

/* One document holding every site setting the admin can change. Secrets are stored encrypted. */
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'site', unique: true },
    general: {
      siteName: { type: String, default: 'aapkageet.in' },
      tagline: { type: String, default: 'Personalised songs by Aapkageet' },
      supportEmail: { type: String, default: 'support@aapkageet.in' },
      supportPhone: String,
      whatsapp: String,
      address: String,
      supportHours: { type: String, default: 'Mon–Sat, 11:00 AM – 6:30 PM' },
      currency: { type: String, default: 'INR' },
    },
    branding: {
      logo: String,
      logoDark: String,
      favicon: String,
      checkoutLogo: String,
    },
    seo: {
      defaultTitle: { type: String, default: 'aapkageet.in' },
      titleSuffix: { type: String, default: ' – aapkageet.in | Operated by PSP Ventures' },
      defaultDescription: String,
      ogImage: String,
      googleSiteVerification: String,
      robotsIndex: { type: Boolean, default: true },
    },
    social: {
      instagram: String,
      youtube: String,
      facebook: String,
      twitter: String,
    },
    payments: {
      razorpayMode: { type: String, enum: ['test', 'live'], default: 'test' },
      razorpayKeyId: String,
      razorpayKeySecret: String, // encrypted
      razorpayWebhookSecret: String, // encrypted
      enabled: { type: Boolean, default: false },
    },
    email: {
      host: String,
      port: { type: Number, default: 465 },
      secure: { type: Boolean, default: true },
      user: String,
      password: String, // encrypted
      fromName: { type: String, default: 'aapkageet.in' },
      fromEmail: String,
      adminNotifyEmail: String,
    },
    /* Code added to every website page (not the admin panel): analytics, pixels, chat widgets… */
    scripts: {
      head: { type: String, default: '' }, // end of <head>
      bodyStart: { type: String, default: '' }, // right after <body>
      footer: { type: String, default: '' }, // just before </body>
    },
    /* Meta ads: Conversions API (services/metaCapi.js) */
    tracking: {
      metaPixelId: String, // empty = taken from the Pixel code in Custom code
      metaCapiToken: String, // encrypted
      metaTestEventCode: String, // only while testing (Events Manager → Test events); empty for real sales
    },
    checkout: {
      orderPrefix: { type: String, default: 'AG' },
      nextOrderNumber: { type: Number, default: 1001 },
    },
  },
  { timestamps: true, minimize: false },
);

export const Setting = mongoose.model('Setting', settingSchema);

export async function getSettings() {
  return (await Setting.findOne({ key: 'site' })) || Setting.create({ key: 'site' });
}
