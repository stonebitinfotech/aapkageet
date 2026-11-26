/*
 * Each page section lives in a folder with:
 *   markup.html     the section's HTML, with placeholders where its <style>/<script> tags sat
 *   styles/NN.css   the section's styles, put back in place as <style> tags
 *   scripts/NN.js   the section's behaviour, run in place by runPageScripts()
 *
 * Putting the styles and scripts back exactly where they were keeps the CSS cascade order
 * and the element order (sibling selectors) identical to the original page.
 * `key` is the section's id in the admin panel (Pages), used to apply edits made there.
 */

let nextId = 0;

const STYLE_SLOT = /<!-- @style (\S+?)((?: [^\s>]+)*) -->/g;
const SCRIPT_SLOT = /<!-- @script (\S+?) -->/g;

const byFileName = (modules) =>
  Object.fromEntries(Object.entries(modules).map(([path, value]) => [path.split('/').pop(), value]));

export function buildSection(markup, styleModules, scriptModules, key) {
  const styles = byFileName(styleModules);
  const scripts = byFileName(scriptModules);
  const queue = [];

  const html = markup
    .replace(STYLE_SLOT, (_, file, attrs) => {
      if (!(file in styles)) throw new Error(`Missing style file ${file}`);
      return `<style${attrs}>\n${styles[file]}</style>`;
    })
    .replace(SCRIPT_SLOT, (_, file) => {
      if (!(file in scripts)) throw new Error(`Missing script file ${file}`);
      const id = `ps${++nextId}`;
      queue.push({ id, code: scripts[file] });
      // an empty, inert placeholder; runPageScripts() swaps in the real script at this spot
      return `<script data-page-script="${id}"></script>`;
    });

  return { key, html, scripts: queue };
}

/* A section made of several parts (e.g. the song page: theme wrapper + 20 content blocks). */
export function joinSections(parts) {
  return {
    parts,
    html: parts.map((part) => part.html).join(''),
    scripts: parts.flatMap((part) => part.scripts),
  };
}

/* Applies admin edits: { key: { markup, styles:[{file,css}], scripts:[{file,js}], visible } } */
export function applySectionEdits(section, edits) {
  if (section.parts) return joinSections(section.parts.map((part) => applySectionEdits(part, edits)));
  const edit = edits?.[section.key];
  if (!edit) return section;
  if (edit.visible === false) return { key: section.key, html: '', scripts: [] };
  const styles = Object.fromEntries((edit.styles || []).map((s) => [s.file, s.css]));
  const scripts = Object.fromEntries((edit.scripts || []).map((s) => [s.file, s.js]));
  return buildSection(edit.markup, styles, scripts, section.key);
}
