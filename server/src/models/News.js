import mongoose from 'mongoose';

const newsSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    oldSlugs: [String],
    excerpt: String,
    content: String,                    // HTML
    coverImage: String,
    author: String,
    tags: [String],
    status: { type: String, enum: ['published', 'draft'], default: 'draft' },
    publishedAt: Date,
    metaTitle: String,
    metaDescription: String,
  },
  { timestamps: true },
);

export const News = mongoose.model('News', newsSchema);
