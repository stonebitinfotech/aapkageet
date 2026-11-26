import mongoose from 'mongoose';

const mediaSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    filename: String,
    originalName: String,
    mimeType: String,
    size: Number,
    alt: String,
    uploadedBy: String,
  },
  { timestamps: true },
);

export const Media = mongoose.model('Media', mediaSchema);
