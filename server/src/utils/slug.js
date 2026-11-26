/* "Personalised Song Gift ❤️" → "personalised-song-gift" */
export function slugify(text) {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

/* A slug not used by another document of this model (adds -2, -3 … if needed). */
export async function uniqueSlug(Model, wanted, excludeId) {
  const base = slugify(wanted) || 'item';
  let slug = base;
  for (let i = 2; await Model.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }); i++) slug = `${base}-${i}`;
  return slug;
}
