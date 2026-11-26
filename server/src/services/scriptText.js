/*
 * Visible text that a section's script puts on the page (popup headings, sample-song names and
 * messages, reaction names, button labels…). It is not in the section's HTML, so it is found in the
 * script's string literals and offered as normal text fields. Only three safe shapes are used:
 *
 *   1. data values:            who: 'Priya',  msg: "Dil se…"      (technical keys like url/img/color are skipped)
 *   2. text between HTML tags: '<div class="t">Let’s create <span>their song</span></div>'
 *   3. text set on elements:   el.textContent = 'Create their song'  (also innerText/placeholder/title/aria-label)
 *
 * Saving rewrites only those characters inside the string literal, escaped for its quote style.
 * Field ids: "jt<script index>.<n>", in the order the texts appear.
 */

const STRING = /(['"])((?:\\.|(?!\1)[^\\\n])*)\1/g;
const TECH_KEY = /^(url|src|img|image|video|audio|poster|href|link|id|key|cls|class(name)?|color|colour|bg|background|border|width|height|size|font|weight|style|type|tag|el|sel|selector|event|ev|tz|zone|time|t|r|o|start|end|delay|duration|ms|icon|svg|path|file|ext|mime|lang|role|data|q|n|i|x|y|w|h|z|mode|kind|v|val|value|fr|to|from|padding|margin|gap|radius|shadow|transform|transition|animation|display|position|rel|fill|occ|occasion|opt|option|match|answer|select|choice|gender|voice|lang(uage)?|code|slug|handle|name_key|field)$/i;
const LOOKS_LIKE_CODE = /^[\d.\s-]+(px|em|rem|%|vh|vw|s|ms)\b|[{};=]|^\s*[.#[]|https?:|\/(assets|uploads)\/|\.(png|jpe?g|webp|gif|svg|mp3|mp4|m4a|css|js)\b|^[\w-]+$|^[A-Z][a-z]+\/[A-Z]/;
const SETTER = /(?:\.(?:textContent|innerText)\s*=|\.setAttribute\(\s*['"](?:placeholder|title|aria-label)['"]\s*,|\.(?:placeholder|title)\s*=)\s*$/;

const unescapeJs = (s) => s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\(.)/g, '$1');
const escapeJs = (s, quote) => s.replace(/\\/g, '\\\\').replace(new RegExp(quote, 'g'), `\\${quote}`).replace(/\n/g, '\\n');
const decodeHtml = (s) => s.replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const encodeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* human text: has a word of 2+ letters, and a space or capital/punctuation/emoji (not an identifier like "sghGo") */
const isHuman = (text) => /\p{L}{2,}/u.test(text) && (/\s/.test(text.trim()) || /[\p{Lu}!?…’'.,₹❤]/u.test(text) || /\p{Extended_Pictographic}/u.test(text)) && !LOOKS_LIKE_CODE.test(text);

/* Every editable spot in one script: { start, end, kind: 'js'|'html', quote, text, context } (start/end = raw chars in the script) */
function spots(js) {
  const out = [];
  for (const m of js.matchAll(STRING)) {
    const [, quote, raw] = m;
    const start = m.index + 1;
    const before = js.slice(Math.max(0, m.index - 60), m.index);
    const keyMatch = before.match(/(?:^|[{,\s])([A-Za-z_$][\w$]*)\s*:\s*$/);
    if (raw.includes('<') && raw.includes('>')) {
      // HTML inside the string: each text run between tags
      for (const t of raw.matchAll(/>([^<>]+)</g)) {
        const text = decodeHtml(unescapeJs(t[1])).trim();
        if (!isHuman(text)) continue;
        const lead = t[1].match(/^\s*/)[0].length;
        const trail = t[1].match(/\s*$/)[0].length;
        out.push({ start: start + t.index + 1 + lead, end: start + t.index + 1 + t[1].length - trail, kind: 'html', quote, text, context: 'text in popup / block HTML' });
      }
      continue;
    }
    const text = unescapeJs(raw);
    if (!isHuman(text)) continue;
    if (keyMatch && !TECH_KEY.test(keyMatch[1])) out.push({ start, end: start + raw.length, kind: 'js', quote, text, context: keyMatch[1] });
    else if (SETTER.test(before)) out.push({ start, end: start + raw.length, kind: 'js', quote, text, context: 'text set by the script' });
  }
  return out;
}

export function extractScriptText(scripts = []) {
  const fields = [];
  scripts.forEach((script, i) => {
    spots(script.js).forEach((s, n) => {
      fields.push({ id: `jt${i}.${n}`, type: s.text.length > 90 ? 'textarea' : 'text', label: 'Text from the section’s script', context: `${s.context} · ${script.file}`, value: s.text });
    });
  });
  return fields;
}

/* values = { "jt0.3": "New text" } → new scripts array (only the edited characters change).
 * Throws (with .status 400) when a new text has no words: the field would disappear from the editor. */
export function applyScriptText(scripts = [], values = {}) {
  return scripts.map((script, i) => {
    const edits = [];
    spots(script.js).forEach((s, n) => {
      const id = `jt${i}.${n}`;
      if (!(id in values) || values[id] === s.text) return;
      // plain script text may end up in innerHTML: no tags there (they would also change which texts are found)
      const value = s.kind === 'js' ? String(values[id]).replace(/[<>]/g, '') : String(values[id]);
      if (!isHuman(value)) {
        throw Object.assign(new Error(`"${value || '(empty)'}" can't be used: script texts need at least one word. To remove a text, use the Code tab.`), { status: 400 });
      }
      edits.push([s.start, s.end, escapeJs(s.kind === 'html' ? encodeHtml(value) : value, s.quote)]);
    });
    let js = script.js;
    for (const [from, to, text] of edits.sort((a, b) => b[0] - a[0])) js = js.slice(0, from) + text + js.slice(to);
    return { file: script.file, js };
  });
}
