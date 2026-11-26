import mongoose from 'mongoose';

const discountSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ['percent', 'fixed'], default: 'percent' },
    value: { type: Number, required: true, min: 0 },     // percent, or paise for fixed
    minOrder: { type: Number, default: 0 },              // paise
    maxUses: { type: Number, default: null },
    used: { type: Number, default: 0 },
    startsAt: Date,
    endsAt: Date,
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

/* Amount (paise) this code takes off a subtotal, or an error message. */
discountSchema.methods.amountFor = function amountFor(subtotal) {
  const now = new Date();
  if (!this.active) return { error: 'Enter a valid discount code' };
  if (this.startsAt && now < this.startsAt) return { error: 'Enter a valid discount code' };
  if (this.endsAt && now > this.endsAt) return { error: 'This discount code has expired' };
  if (this.maxUses != null && this.used >= this.maxUses) return { error: 'This discount code has been used up' };
  if (subtotal < this.minOrder) return { error: 'Your order does not meet the minimum for this code' };
  const amount = this.type === 'percent' ? Math.round((subtotal * this.value) / 100) : this.value;
  return { amount: Math.min(amount, subtotal) };
};

export const Discount = mongoose.model('Discount', discountSchema);
