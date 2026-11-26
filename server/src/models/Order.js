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
  },
  { timestamps: true },
);

export const Order = mongoose.model('Order', orderSchema);
