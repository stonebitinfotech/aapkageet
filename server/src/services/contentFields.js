import * as cheerio from 'cheerio';
import { decodeHTML } from 'entities';

/*
 * Turns a section's HTML into a list of simple fields the admin can edit
 * (texts, images, links, videos, placeholders) and writes edited values back.
 *
 * Saving changes only the exact characters of the edited text / attribute in the original HTML
 * (everything else stays byte-for-byte the same). Fields are found in document order, so their ids
 * ("t3", "img2.src") stay stable as long as the section's structure is not edited in the code editor.
 */

const load = (html) => cheerio.load(html, {
  xml: { xmlMode: false, decodeEntities: false, recognizeSelfClosing: false, withStartIndices: true, withEndIndices: true },
}, false);
const encodeText = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const encodeAttr = (text) => encodeText(text).replace(/"/g, '&quot;');

const SKIP = new Set(['script', 'style', 'noscript', 'svg']);
const PRICE_ATTRS = ['data-price', 'data-compare-price', 'data-save'];
const ATTRS = {
  img: [['src', 'image', 'Image'], ['alt', 'text', 'Image description (alt)']],
  a: [['href', 'link', 'Link URL']],
  video: [['src', 'video', 'Video'], ['poster', 'image', 'Video cover image']],
  source: [['src', 'video', 'Media file']],
  audio: [['src', 'audio', 'Audio']],
  input: [['placeholder', 'text', 'Input placeholder']],
  textarea: [['placeholder', 'text', 'Input placeholder']],
};
const TEXT_LABEL = {
  h1: 'Main heading', h2: 'Heading', h3: 'Sub-heading', h4: 'Sub-heading', h5: 'Small heading', h6: 'Small heading',
  p: 'Paragraph', a: 'Link text', button: 'Button text', li: 'List item', label: 'Label', summary: 'Question',
  th: 'Table heading', td: 'Table cell', q: 'Quote', blockquote: 'Quote', small: 'Small text', strong: 'Bold text',
  b: 'Bold text', em: 'Emphasis', mark: 'Highlight', s: 'Old price', option: 'Option',
};

function labelFor(el) {
  let node = el;
  while (node && node.type === 'tag') {
    if (TEXT_LABEL[node.name]) return TEXT_LABEL[node.name];
    node = node.parent;
  }
  return 'Text';
}

const hint = (el) => {
  const cls = (el.attribs?.class || '').split(/\s+/).find(Boolean);
  return cls ? cls.replace(/[-_]+/g, ' ') : el.name;
};

function walk($, visit) {
  let t = 0;
  const counters = {};
  const step = (node) => {
    for (const child of node.children || []) {
      if (child.type === 'text') {
        if (child.data.trim()) visit({ kind: 'text', id: `t${++t}`, node: child });
      } else if (child.type === 'tag') {
        if (SKIP.has(child.name)) continue;
        // prices are filled in from the product (see src/lib/productPrice.js): edited under Home page → Price
        if (PRICE_ATTRS.some((a) => child.attribs[a] !== undefined)) continue;
        const attrs = (ATTRS[child.name] || []).filter(([attr]) => child.attribs[attr] !== undefined);
        if (attrs.length) {
          const n = (counters[child.name] = (counters[child.name] || 0) + 1);
          for (const [attr, type, label] of attrs) visit({ kind: 'attr', id: `${child.name}${n}.${attr}`, node: child, attr, type, label });
        }
        step(child);
      }
    }
  };
  step($.root()[0]);
}

/* [{ id, type, label, context, value }] */
export function extractFields(markup) {
  const $ = load(markup);
  const fields = [];
  walk($, (f) => {
    if (f.kind === 'text') {
      const raw = f.node.data;
      fields.push({ id: f.id, type: raw.trim().length > 90 ? 'textarea' : 'text', label: labelFor(f.node.parent), context: hint(f.node.parent), value: decodeHTML(raw.trim()) });
    } else {
      fields.push({ id: f.id, type: f.type, label: f.label, context: hint(f.node), value: decodeHTML(f.node.attribs[f.attr] || '') });
    }
  });
  return fields;
}

/* index of the ">" that ends the opening tag starting at `start` (quotes respected) */
function tagEnd(html, start) {
  let quote = null;
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (quote) { if (c === quote) quote = null; } else if (c === '"' || c === "'") quote = c; else if (c === '>') return i;
  }
  return html.length - 1;
}

/* values = { id: newValue }; returns the markup with only those spots changed */
export function applyFields(markup, values) {
  const $ = load(markup);
  const edits = [];
  walk($, (f) => {
    if (!(f.id in values)) return;
    const value = String(values[f.id] ?? '');
    if (f.kind === 'text') {
      const raw = markup.slice(f.node.startIndex, f.node.endIndex + 1);
      if (decodeHTML(raw.trim()) === value) return;
      const lead = raw.match(/^\s*/)[0];
      const trail = raw.match(/\s*$/)[0];
      edits.push([f.node.startIndex, f.node.endIndex + 1, lead + encodeText(value) + trail]); // keep surrounding whitespace
    } else {
      if (decodeHTML(f.node.attribs[f.attr] || '') === value) return;
      const start = f.node.startIndex;
      const tag = markup.slice(start, tagEnd(markup, start) + 1);
      const re = new RegExp(`(\\s${f.attr}\\s*=\\s*)(?:"[^"]*"|'[^']*'|[^\\s>]+)`, 'i');
      const m = re.exec(tag);
      if (m) edits.push([start + m.index, start + m.index + m[0].length, `${m[1]}"${encodeAttr(value)}"`]);
    }
  });
  let out = markup;
  for (const [from, to, text] of edits.sort((a, b) => b[0] - a[0])) out = out.slice(0, from) + text + out.slice(to);
  return out;
}
