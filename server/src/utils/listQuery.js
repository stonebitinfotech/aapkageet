import mongoose from 'mongoose';
import { ApiError } from './http.js';

/*
 * Shared list behaviour for every admin table:
 *   ?page=1&limit=20&sort=createdAt&order=desc&q=search&status=paid&from=2026-01-01&to=2026-12-31
 * Returns { items, total, page, limit, pages }.
 */
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listQuery(Model, query, { searchFields = [], sortable = [], filters = [], select, defaultSort = 'createdAt' } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const sortField = sortable.includes(query.sort) ? query.sort : defaultSort;
  const order = query.order === 'asc' ? 1 : -1;

  const where = {};
  if (query.q && searchFields.length) {
    const re = new RegExp(escape(String(query.q).trim()), 'i');
    where.$or = searchFields.map((f) => ({ [f]: re }));
  }
  for (const f of filters) {
    if (query[f] !== undefined && query[f] !== '') where[f] = query[f] === 'true' ? true : query[f] === 'false' ? false : query[f];
  }
  if (query.from || query.to) {
    where.createdAt = {};
    if (query.from) where.createdAt.$gte = new Date(query.from);
    if (query.to) where.createdAt.$lte = new Date(`${query.to}T23:59:59.999Z`);
  }

  const [items, total] = await Promise.all([
    Model.find(where).select(select).sort({ [sortField]: order, _id: order }).skip((page - 1) * limit).limit(limit).lean(),
    Model.countDocuments(where),
  ]);
  return { items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
}

/* Validates a list of ids for bulk actions. */
export function idList(ids) {
  if (!Array.isArray(ids) || !ids.length) throw new ApiError(400, 'Select at least one item');
  if (ids.length > 500) throw new ApiError(400, 'Too many items at once (max 500)');
  if (!ids.every((id) => mongoose.isValidObjectId(id))) throw new ApiError(400, 'Invalid id in selection');
  return ids;
}
