import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    oldSlugs: [String],                                   // kept so old links redirect
    shortDescription: String,
    description: String,                                  // HTML
    price: { type: Number, required: true, min: 0 },      // paise
    compareAtPrice: { type: Number, min: 0 },             // paise
    sku: String,
    variantId: String,                                    // id used by the storefront cart
    available: { type: Boolean, default: true },
    stock: { type: Number, default: null },               // null = unlimited (digital)
    images: [{ url: String, alt: String }],
    tags: [String],
    type: String,
    vendor: String,
    status: { type: String, enum: ['active', 'draft', 'archived'], default: 'active' },
    pageId: String,                                       // designed product page in Pages (if any)
    metaTitle: String,
    metaDescription: String,
    legacyId: String,                                     // id from the old Shopify store
  },
  { timestamps: true },
);

productSchema.index({ title: 'text', tags: 'text', description: 'text' });

export const Product = mongoose.model('Product', productSchema);
