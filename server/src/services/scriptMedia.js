/*
 * Images, videos and songs that a section's script puts on the page (e.g. sample-song tiles,
 * occasion cards, WhatsApp screenshots on the song page). They are not in the HTML, so they are
 * found as file paths inside the script text and offered as normal image / media fields.
 *
 * Field ids: "js<script index>.<match index>", e.g. "js0.3"
 */

const MEDIA = /(['"`])((?:(?:\.\.)?\/(?:assets|uploads)\/|(?:images|videos|audio)\/)[^'"`\s]+?\.(jpe?g|png|webp|gif|svg|mp4|webm|mp3|m4a))(\?[^'"`\s]*)?\1/gi;
const typeOf = (ext) => (/mp4|webm/i.test(ext) ? 'video' : /mp3|m4a/i.test(ext) ? 'audio' : 'image');
/* some scripts store paths relative to /assets/ ("images/x.jpg", or "../uploads/x.jpg" after a replacement) */
const toUrl = (p) => (p.startsWith('../') ? p.slice(2) : p.startsWith('/') ? p : `/assets/${p}`);

export function extractScriptMedia(scripts = []) {
  const fields = [];
  scripts.forEach((script, i) => {
    let n = 0;
    for (const m of script.js.matchAll(MEDIA)) {
      fields.push({ id: `js${i}.${n++}`, type: typeOf(m[3]), label: `${typeOf(m[3]) === 'image' ? 'Image' : 'Media'} used by the section's script`, context: script.file, value: toUrl(m[2]) });
    }
  });
  return fields;
}

/* values = { "js0.3": "/uploads/new.jpg" } → new scripts array */
export function applyScriptMedia(scripts = [], values = {}) {
  return scripts.map((script, i) => {
    let n = 0;
    const js = script.js.replace(MEDIA, (whole, q, p, ext, query = '') => {
      const id = `js${i}.${n++}`;
      if (!(id in values) || values[id] === toUrl(p)) return whole;
      const next = String(values[id]);
      // keep the script's own style of path: absolute, or relative to "/assets/" ("/assets/" + "../uploads/x.jpg" = "/uploads/x.jpg")
      const written = p.startsWith('/') ? next : next.startsWith('/assets/') ? next.slice('/assets/'.length) : `..${next}`;
      return `${q}${written}${query}${q}`;
    });
    return { file: script.file, js };
  });
}
