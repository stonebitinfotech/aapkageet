import { Media } from '../models/Media.js';
import { logActivity } from '../models/Activity.js';
import { fileUrl } from '../middleware/upload.js';
import { asyncHandler, ApiError } from '../utils/http.js';

/* POST /api/admin/media  (form field "files", up to 20) */
export const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.files?.length) throw new ApiError(400, 'Choose a file to upload');
  const items = await Media.insertMany(req.files.map((f) => ({
    url: fileUrl(f), filename: f.filename, originalName: f.originalname, mimeType: f.mimetype, size: f.size, uploadedBy: req.user.email,
  })));
  logActivity(req, 'created', 'media', null, items.map((m) => m.originalName).join(', '));
  res.status(201).json({ items });
});
