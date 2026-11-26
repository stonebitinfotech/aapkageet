import { asyncHandler, ApiError, pick } from '../utils/http.js';
import { listQuery, idList } from '../utils/listQuery.js';
import { uniqueSlug, slugify } from '../utils/slug.js';
import { logActivity } from '../models/Activity.js';

/*
 * Standard admin endpoints for a model:
 *   GET /           list (pagination, sorting, search, filters)
 *   GET /:id        one item
 *   POST /          create
 *   PUT /:id        update
 *   DELETE /:id     delete
 *   POST /bulk-delete  { ids: [...] }
 *
 * options: entity (name for the activity log), fields (writable), search, sortable, filters,
 *          slugFrom (field used to make the slug when none is given), label (item → text for the log),
 *          beforeSave(data, req, existing), afterDelete(items)
 */
export function crud(Model, options) {
  const { entity, fields, search = [], sortable = [], filters = [], slugFrom, label = (d) => d.title || d.name || d.code || d._id, beforeSave, afterDelete, select } = options;

  async function prepare(body, req, existing) {
    const data = pick(body, fields);
    if (slugFrom) {
      const wanted = data.slug !== undefined ? data.slug : existing ? undefined : data[slugFrom];
      if (wanted !== undefined) {
        if (!slugify(wanted)) throw new ApiError(400, 'Slug cannot be empty', { slug: 'Slug cannot be empty' });
        data.slug = await uniqueSlug(Model, wanted, existing?._id);
        if (existing && existing.slug !== data.slug) data.oldSlugs = [...new Set([...(existing.oldSlugs || []), existing.slug])].filter((s) => s !== data.slug);
      }
    }
    if (beforeSave) await beforeSave(data, req, existing);
    return data;
  }

  return {
    list: asyncHandler(async (req, res) => {
      res.json(await listQuery(Model, req.query, { searchFields: search, sortable, filters, select }));
    }),

    get: asyncHandler(async (req, res) => {
      const item = await Model.findById(req.params.id).lean();
      if (!item) throw new ApiError(404, 'Not found');
      res.json(item);
    }),

    create: asyncHandler(async (req, res) => {
      const item = await Model.create(await prepare(req.body, req));
      logActivity(req, 'created', entity, item._id, label(item));
      res.status(201).json(item);
    }),

    update: asyncHandler(async (req, res) => {
      const existing = await Model.findById(req.params.id);
      if (!existing) throw new ApiError(404, 'Not found');
      existing.set(await prepare(req.body, req, existing));
      await existing.save();
      logActivity(req, 'updated', entity, existing._id, label(existing));
      res.json(existing);
    }),

    remove: asyncHandler(async (req, res) => {
      const item = await Model.findByIdAndDelete(req.params.id);
      if (!item) throw new ApiError(404, 'Not found');
      if (afterDelete) await afterDelete([item]);
      logActivity(req, 'deleted', entity, item._id, label(item));
      res.json({ deleted: 1 });
    }),

    bulkRemove: asyncHandler(async (req, res) => {
      const ids = idList(req.body.ids);
      const items = afterDelete ? await Model.find({ _id: { $in: ids } }) : [];
      const { deletedCount } = await Model.deleteMany({ _id: { $in: ids } });
      if (afterDelete) await afterDelete(items);
      logActivity(req, 'deleted', entity, null, `${deletedCount} items`);
      res.json({ deleted: deletedCount });
    }),
  };
}

/* Mounts the standard endpoints on a router. */
export function mountCrud(router, path, controller, { only } = {}) {
  const has = (name) => !only || only.includes(name);
  if (has('list')) router.get(path, controller.list);
  if (has('bulkRemove')) router.post(`${path}/bulk-delete`, controller.bulkRemove);
  if (has('get')) router.get(`${path}/:id`, controller.get);
  if (has('create')) router.post(path, controller.create);
  if (has('update')) router.put(`${path}/:id`, controller.update);
  if (has('remove')) router.delete(`${path}/:id`, controller.remove);
}
