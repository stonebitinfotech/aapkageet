import { Page } from '../models/Page.js';
import { logActivity } from '../models/Activity.js';
import { asyncHandler, ApiError, pick } from '../utils/http.js';
import { extractFields, applyFields } from '../services/contentFields.js';
import { extractScriptMedia, applyScriptMedia } from '../services/scriptMedia.js';
import { extractScriptText, applyScriptText } from '../services/scriptText.js';

/* Fields shown in the admin: texts/images/links in the HTML + images/media and visible texts the section's script uses */
const sectionFields = (s) => [...extractFields(s.markup), ...extractScriptText(s.scripts), ...extractScriptMedia(s.scripts)];
const isChanged = (s) => Boolean(s.edited) || s.markup !== s.originalMarkup;
const sectionView = (s) => ({ key: s.key, name: s.name, shared: s.shared, visible: s.visible, updatedAt: s.updatedAt, changed: isChanged(s), fields: sectionFields(s) });

/* All pages (without section code) for the Pages list. */
export const listPages = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').toLowerCase();
  const pages = await Page.find().select('pageId path title type metaTitle metaDescription updatedAt sections.key sections.name sections.updatedAt').sort({ type: 1, path: 1 }).lean();
  res.json({
    items: pages
      .filter((p) => !q || `${p.title} ${p.path}`.toLowerCase().includes(q))
      .map((p) => ({ ...p, sectionCount: p.sections.length, sections: undefined })),
  });
});

async function findPage(pageId) {
  const page = await Page.findOne({ pageId });
  if (!page) throw new ApiError(404, 'Page not found');
  return page;
}

/* One page: SEO fields + every section with its editable fields. */
export const getPage = asyncHandler(async (req, res) => {
  const page = await findPage(req.params.pageId);
  res.json({
    ...pick(page.toObject(), ['_id', 'pageId', 'path', 'title', 'type', 'metaTitle', 'metaDescription', 'ogImage', 'updatedAt']),
    sections: page.sections
      .sort((a, b) => a.order - b.order)
      .map(sectionView),
  });
});

export const updatePageMeta = asyncHandler(async (req, res) => {
  const page = await findPage(req.params.pageId);
  page.set(pick(req.body, ['title', 'metaTitle', 'metaDescription', 'ogImage']));
  await page.save();
  logActivity(req, 'updated', 'page', page.pageId, `${page.title} (SEO)`);
  res.json({ ok: true });
});

/* Shared sections (footer) live on every page: change them everywhere. */
async function sectionTargets(page, key) {
  const section = page.sections.find((s) => s.key === key);
  if (!section) throw new ApiError(404, 'Section not found');
  return section.shared ? Page.find({ 'sections.key': key, 'sections.shared': true }) : [page];
}

async function updateSection(req, res, change) {
  const page = await findPage(req.params.pageId);
  const targets = await sectionTargets(page, req.params.key);
  for (const target of targets) {
    const section = target.sections.find((s) => s.key === req.params.key);
    change(section);
    section.updatedBy = req.user.email;
    await target.save();
  }
  logActivity(req, 'updated', 'page', page.pageId, `${page.title} → ${req.params.key}`);
  const section = (await findPage(req.params.pageId)).sections.find((s) => s.key === req.params.key);
  res.json(sectionView(section));
}

/* Simple editing: { fields: { t3: "New heading", "img1.src": "/uploads/…" } } */
export const updateSectionFields = asyncHandler(async (req, res) =>
  updateSection(req, res, (s) => {
    const values = req.body.fields || {};
    const group = (prefix) => Object.fromEntries(Object.entries(values).filter(([id]) => id.startsWith(prefix)));
    const htmlValues = Object.fromEntries(Object.entries(values).filter(([id]) => !id.startsWith('js') && !id.startsWith('jt')));
    const mediaValues = group('js');
    const textValues = group('jt');
    s.markup = applyFields(s.markup, htmlValues);
    if (Object.keys(mediaValues).length) { s.scripts = applyScriptMedia(s.scripts, mediaValues); s.edited = true; }
    if (Object.keys(textValues).length) {
      try { s.scripts = applyScriptText(s.scripts, textValues); } catch (e) { throw new ApiError(e.status || 400, e.message); }
      s.edited = true;
    }
  }));

/* Code (advanced) for one section. */
export const getSectionCode = asyncHandler(async (req, res) => {
  const page = await findPage(req.params.pageId);
  const s = page.sections.find((x) => x.key === req.params.key);
  if (!s) throw new ApiError(404, 'Section not found');
  res.json({ key: s.key, name: s.name, markup: s.markup, styles: s.styles, scripts: s.scripts });
});

export const updateSectionCode = asyncHandler(async (req, res) =>
  updateSection(req, res, (s) => {
    if (typeof req.body.markup === 'string') s.markup = req.body.markup;
    if (Array.isArray(req.body.styles)) s.styles = req.body.styles.map((x) => pick(x, ['file', 'css']));
    if (Array.isArray(req.body.scripts)) s.scripts = req.body.scripts.map((x) => pick(x, ['file', 'js']));
    s.edited = true;
  }));

export const setSectionVisible = asyncHandler(async (req, res) =>
  updateSection(req, res, (s) => { s.visible = Boolean(req.body.visible); }));

export const resetSection = asyncHandler(async (req, res) =>
  updateSection(req, res, (s) => {
    s.markup = s.originalMarkup;
    if (s.originalScripts?.length || s.originalStyles?.length) {
      s.scripts = s.originalScripts;
      s.styles = s.originalStyles;
    }
    s.edited = false;
  }));
