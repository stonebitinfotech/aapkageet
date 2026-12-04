import mongoose from 'mongoose';

/*
 * One website session (like Shopify's): starts on the first page view and ends after 30 minutes without
 * activity. Filled by the small tracker every site page loads (services/visits.js). Used by the admin
 * dashboard for live visitors, sessions, conversion rate and the conversion funnel.
 */
const visitSchema = new mongoose.Schema(
  {
    sid: { type: String, required: true, unique: true }, // session id
    vid: { type: String, index: true }, // visitor id (same browser on later days)
    startedAt: { type: Date, default: Date.now },
    lastSeen: { type: Date, default: Date.now, index: true },
    pageviews: { type: Number, default: 0 },
    landing: String,
    lastPath: String,
    source: String, // fb / ig / google.com / direct …
    medium: String, // paid / referral / direct
    device: String, // mobile / desktop
    reachedForm: { type: Boolean, default: false }, // opened /create-song or /checkout
    startedPayment: { type: Boolean, default: false }, // an order was created (payment window opened)
    converted: { type: Boolean, default: false }, // that order was paid
  },
  { versionKey: false },
);

visitSchema.index({ startedAt: 1 }, { expireAfterSeconds: 400 * 86400 }); // range queries + deleted after ~13 months

export const Visit = mongoose.model('Visit', visitSchema);
