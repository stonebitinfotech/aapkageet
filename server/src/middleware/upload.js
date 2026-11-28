import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/http.js';

const ALLOWED = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/svg+xml': '.svg',
  'image/x-icon': '.ico', 'image/vnd.microsoft.icon': '.ico', 'video/mp4': '.mp4', 'video/webm': '.webm', 'audio/mpeg': '.mp3', 'application/pdf': '.pdf',
};

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    const dir = path.join(env.uploadDir, new Date().toISOString().slice(0, 7)); // uploads/2026-11
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(_req, file, cb) {
    const base = path.parse(file.originalname).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50) || 'file';
    cb(null, `${base}-${crypto.randomBytes(4).toString('hex')}${ALLOWED[file.mimetype]}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (ALLOWED[file.mimetype]) cb(null, true);
    else cb(new ApiError(400, `File type not allowed: ${file.mimetype}`));
  },
});

/* Public URL for a stored file, e.g. /uploads/2026-11/logo-1a2b3c4d.png */
export const fileUrl = (file) => `/uploads/${path.relative(env.uploadDir, file.path).split(path.sep).join('/')}`;
