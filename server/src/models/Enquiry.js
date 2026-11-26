import mongoose from 'mongoose';

const enquirySchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: String,
    message: String,
    source: { type: String, default: 'contact' },   // which form
    page: String,
    status: { type: String, enum: ['new', 'read', 'replied', 'closed'], default: 'new' },
    adminNote: String,
    ip: String,
  },
  { timestamps: true },
);

export const Enquiry = mongoose.model('Enquiry', enquirySchema);
