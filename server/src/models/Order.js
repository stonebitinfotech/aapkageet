import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    number: { type: String, required: true, unique: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: String,
    billingAddress: {
      country: String, firstName: String, lastName: String, address: String, city: String, state: String, pin: String,
    },
    items: [{
      productId: String, variantId: String, title: String, quantity: Number, price: Number, // paise
    }],
    subtotal: Number,
    discountCode: String,
    discountAmount: { type: Number, default: 0 },
    total: Number,
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['pending', 'paid', 'processing', 'delivered', 'cancelled', 'refunded', 'failed'], default: 'pending' },
    payment: {
      provider: { type: String, default: 'razorpay' },
      razorpayOrderId: String,
      razorpayPaymentId: String,
      razorpaySignature: String,
      method: String,
      paidAt: Date,
    },
    // answers from the product page form ("Create your song": who it's for, name, occasion, story…)
    details: [{ _id: false, label: String, value: String }],
    notes: String,
    source: { type: String, default: 'checkout' },
    // which ad / website the customer came from (services/attribution.js); empty = came directly or before tracking
    attribution: {
      source: String, medium: String, campaign: String, term: String, content: String,
      campaignId: String, adsetId: String, adId: String, fbclid: String, gclid: String,
      landingPage: String, referrer: String, clickedAt: Date,
    },
    // for Meta's Conversions API (services/metaCapi.js): browser ids at order time; not shown in the admin
    tracking: { fbp: String, fbc: String, ip: String, userAgent: String },
    metaCapi: { sentAt: Date, error: String },
    sessionId: String, // website session (models/Visit.js) the order was made in: dashboard funnel
  },
  { timestamps: true },
);

export const Order = mongoose.model('Order', orderSchema);
