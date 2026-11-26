import mongoose from 'mongoose';

/*
 * A website page and its sections. Each section keeps the original HTML (with its style/script
 * placeholders) plus its styles and scripts, so the admin can change text/images/links through
 * simple fields or edit the code directly. `originalMarkup` allows "reset to original".
 */
const sectionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },        // folder name, e.g. "01-hero" or "site-footer"
    name: { type: String, required: true },       // readable name, e.g. "Hero"
    order: { type: Number, default: 0 },
    shared: { type: Boolean, default: false },    // used on every page (footer)
    markup: { type: String, default: '' },
    originalMarkup: { type: String, default: '' },
    styles: [{ file: String, css: String }],
    scripts: [{ file: String, js: String }],
    originalStyles: [{ file: String, css: String }],
    originalScripts: [{ file: String, js: String }],
    edited: { type: Boolean, default: false },    // changed in the admin (fields or code)
    visible: { type: Boolean, default: true },
    updatedBy: String,
  },
  { timestamps: true },
);

const pageSchema = new mongoose.Schema(
  {
    pageId: { type: String, required: true, unique: true },   // e.g. "home", "page-contact"
    path: { type: String, required: true },                   // e.g. "/pages/contact"
    title: { type: String, required: true },                  // readable name in the admin
    type: { type: String, enum: ['home', 'page', 'product', 'collection', 'search', 'cart', 'system'], default: 'page' },
    metaTitle: String,
    metaDescription: String,
    ogImage: String,
    sections: [sectionSchema],
  },
  { timestamps: true },
);

export const Page = mongoose.model('Page', pageSchema);
