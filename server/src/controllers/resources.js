import fs from 'node:fs/promises';
import path from 'node:path';
import { crud } from './crud.js';
import { Product } from '../models/Product.js';
import { News } from '../models/News.js';
import { Order } from '../models/Order.js';
import { Enquiry } from '../models/Enquiry.js';
import { Discount } from '../models/Discount.js';
import { User } from '../models/User.js';
import { Media } from '../models/Media.js';
import { Activity } from '../models/Activity.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/http.js';

const META = ['metaTitle', 'metaDescription'];

export const products = crud(Product, {
  entity: 'product',
  fields: ['title', 'slug', 'shortDescription', 'description', 'price', 'compareAtPrice', 'sku', 'available', 'stock', 'images', 'tags', 'type', 'vendor', 'status', 'pageId', ...META],
  search: ['title', 'slug', 'sku', 'tags'],
  sortable: ['title', 'price', 'status', 'createdAt', 'updatedAt'],
  filters: ['status', 'available'],
  slugFrom: 'title',
  beforeSave(data, _req, existing) {
    for (const k of ['price', 'compareAtPrice']) if (data[k] !== undefined && data[k] !== null && data[k] !== '') data[k] = Math.round(Number(data[k]));
    if (!existing && !data.variantId) data.variantId = String(Date.now());
  },
});

export const news = crud(News, {
  entity: 'news',
  fields: ['title', 'slug', 'excerpt', 'content', 'coverImage', 'author', 'tags', 'status', 'publishedAt', ...META],
  search: ['title', 'slug', 'excerpt', 'tags'],
  sortable: ['title', 'status', 'publishedAt', 'createdAt', 'updatedAt'],
  filters: ['status'],
  slugFrom: 'title',
  beforeSave(data, _req, existing) {
    if (data.status === 'published' && !data.publishedAt && !existing?.publishedAt) data.publishedAt = new Date();
  },
});

export const orders = crud(Order, {
  entity: 'order',
  fields: ['status', 'notes'],
  search: ['number', 'email', 'phone', 'billingAddress.firstName', 'billingAddress.lastName', 'payment.razorpayPaymentId', 'details.value', 'attribution.campaign', 'attribution.term', 'attribution.content'],
  sortable: ['number', 'total', 'status', 'createdAt'],
  filters: ['status', 'source'],
  select: '-tracking', // browser ids / IP are only for Meta's Conversions API
  label: (o) => o.number,
});

export const enquiries = crud(Enquiry, {
  entity: 'enquiry',
  fields: ['status', 'adminNote'],
  search: ['name', 'email', 'phone', 'message'],
  sortable: ['name', 'email', 'status', 'createdAt'],
  filters: ['status', 'source'],
  label: (e) => e.email,
});

export const discounts = crud(Discount, {
  entity: 'discount',
  fields: ['code', 'type', 'value', 'minOrder', 'maxUses', 'startsAt', 'endsAt', 'active'],
  search: ['code'],
  sortable: ['code', 'value', 'used', 'active', 'createdAt'],
  filters: ['active', 'type'],
});

export const users = crud(User, {
  entity: 'user',
  fields: ['name', 'email', 'password', 'role', 'active'],
  search: ['name', 'email'],
  sortable: ['name', 'email', 'role', 'createdAt', 'lastLoginAt'],
  filters: ['role', 'active'],
  label: (u) => u.email,
  beforeSave(data, req, existing) {
    if (!data.password) delete data.password; // empty = keep the current password
    if (existing && String(existing._id) === String(req.user._id) && (data.active === false || data.role === 'editor')) {
      throw new ApiError(400, 'You cannot disable or demote your own account');
    }
  },
});

export const media = crud(Media, {
  entity: 'media',
  fields: ['alt'],
  search: ['originalName', 'alt', 'url'],
  sortable: ['originalName', 'size', 'createdAt'],
  filters: ['mimeType'],
  label: (m) => m.originalName,
  async afterDelete(items) {
    for (const m of items) {
      if (m.url?.startsWith('/uploads/')) await fs.rm(path.join(env.uploadDir, m.url.slice(9)), { force: true });
    }
  },
});

export const activity = crud(Activity, {
  entity: 'activity',
  fields: [],
  search: ['user', 'action', 'entity', 'label'],
  sortable: ['createdAt', 'user', 'entity'],
  filters: ['entity', 'action'],
});
