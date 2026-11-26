import known from './data/search-known.json';
import { products, productById } from './catalog';

/*
 * Search over the product catalogue.
 *
 * 1. Answers recorded from the store's own search (src/storefront/data/search-known.json) are
 *    used first: same products, same order, same suggestions.
 * 2. Anything else is matched here, close to how the store behaves: whole words or the start of
 *    the last word, plurals and spelling variants, small typos, title matches ranked first.
 * 3. Like the store, a search never comes back empty: unknown words show the song product.
 */

const normalise = (q) => q.trim().toLowerCase().replace(/\s+/g, ' ');
const tokens = (text) => String(text).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').match(/[\p{L}\p{N}]+/gu) || [];

/* "planners" → "planner", "diaries" → "diary", "personalized" → "personalised" */
function stem(word) {
  let w = word.replace(/iz(e|ed|es|ing|ation)$/, 'is$1');
  if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`;
  else if (w.length > 3 && w.endsWith('es') && /(ch|sh|x|ss)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  return w;
}

/* edit distance, stopping early once it is over the limit */
function distance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, row[j]);
    }
    if (best > limit) return limit + 1;
    prev = row;
  }
  return prev[b.length];
}
const typoLimit = (term) => (term.length >= 8 ? 2 : term.length >= 4 ? 1 : 0);

const FIELDS = [['title', 4], ['type', 3], ['tags', 3], ['vendor', 1], ['description', 1]];
const indexed = products.map((p, order) => ({
  id: String(p.id),
  order,
  fields: FIELDS.map(([name, weight]) => {
    const text = name === 'tags' ? p.tags.join(' ') : p[name];
    return { weight, words: [...new Set(tokens(text).map(stem))] };
  }),
}));

/* how well one search term matches a set of words: 1 exact / start of word, 0.6 typo, 0 none */
function termScore(term, words, isLast) {
  const t = stem(term);
  let best = 0;
  for (const w of words) {
    if (w === t || (isLast && t.length >= 1 && w.startsWith(term))) return 1;
    const limit = typoLimit(t);
    if (limit && distance(t, w, limit) <= limit) best = 0.6;
  }
  return best;
}

function rank(terms, requireAll) {
  const last = terms.length - 1;
  return indexed
    .map((p) => {
      let score = 0;
      let matched = 0;
      terms.forEach((term, i) => {
        const best = Math.max(...p.fields.map((f) => termScore(term, f.words, i === last) * f.weight));
        if (best > 0) matched += 1;
        score += best;
      });
      return { p, score, matched };
    })
    .filter((r) => (requireAll ? r.matched === terms.length : r.matched > 0))
    .sort((a, b) => b.matched - a.matched || b.score - a.score || a.p.order - b.p.order)
    .map((r) => r.p.id);
}

/* recorded answer for this query, or for the same words written differently ("Planners ") */
function recorded(table, q) {
  if (table[q]) return table[q];
  const alt = tokens(q).map(stem).join(' ');
  return table[alt] || null;
}

/* Product ids for a query, in result order. */
export function searchProducts(query) {
  const q = normalise(query);
  if (!q) return [];
  if (q === '*') return products.map((p) => String(p.id));
  // recorded answers can name products that were taken off the site: keep only those still for sale
  const live = (ids) => (ids || []).map(String).filter((id) => productById(id));
  const known_ = live(recorded(known.results, q));
  if (known_.length) return known_;

  const terms = tokens(q);
  if (terms.length) {
    const found = rank(terms, true);
    if (found.length) return found;
    const some = rank(terms, false);
    if (some.length) return some;
  }
  const fallback = live(known.results.xyz);
  return fallback.length ? fallback : products.slice(0, 1).map((p) => String(p.id));
}

/* "<span>digital </span><mark>plan</mark><span>ner</span>" — the way the store highlights suggestions */
function styled(text, q) {
  const at = text.indexOf(q);
  if (at < 0 || !q) return `<span>${text}</span>`;
  const parts = [];
  if (at > 0) parts.push(`<span>${text.slice(0, at)}</span>`);
  parts.push(`<mark>${text.slice(at, at + q.length)}</mark>`);
  if (at + q.length < text.length) parts.push(`<span>${text.slice(at + q.length)}</span>`);
  return parts.join('');
}

/* Search-as-you-type: suggested search phrases [[text, styledHtml]] and product ids. */
export function suggest(query) {
  const q = normalise(query);
  const exact = recorded(known.suggest, q);
  if (exact) return exact;

  // a word being typed: reuse the store's answer for the recorded words it is the start of
  const longer = Object.keys(known.suggest).filter((k) => k.startsWith(q) && !k.includes(' ')).sort((a, b) => a.length - b.length);
  if (q.length >= 2 && longer.length) {
    const phrases = new Map();
    const ids = [];
    for (const key of longer) {
      for (const [text] of known.suggest[key].s) if (text.includes(q) && !phrases.has(text)) phrases.set(text, styled(text, q));
      for (const id of known.suggest[key].p) if (!ids.includes(id)) ids.push(id);
    }
    if (phrases.size || ids.length) return { s: [...phrases].slice(0, 3), p: ids.slice(0, 10) };
  }

  // otherwise: phrases from tags, product types and titles; products from the search above
  const productIds = searchProducts(q).slice(0, 10);
  const last = tokens(q).pop();
  const phrases = new Set();
  if (last) {
    for (const p of products) {
      const candidates = [...p.tags, p.type, tokens(p.title).join(' ')];
      for (const phrase of candidates.map((t) => String(t).toLowerCase().trim()).filter(Boolean)) {
        const words = tokens(phrase);
        const at = words.findIndex((w) => w.startsWith(last));
        if (at < 0) continue;
        phrases.add(words[at]);                                  // the word itself, e.g. "planner"
        if (words.length > 1 && phrase.length <= 40) phrases.add(words.join(' '));
      }
    }
  }
  const sorted = [...phrases].sort((a, b) => a.length - b.length).slice(0, 3);
  return { s: sorted.map((text) => [text, styled(text, q)]), p: productIds };
}
