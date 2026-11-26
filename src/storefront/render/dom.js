/* Small HTML helpers for the in-browser "server" renderers. */

export function parse(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

export function serialize(fragment) {
  const holder = document.createElement('div');
  holder.append(fragment.cloneNode(true));
  return holder.innerHTML;
}

export const escapeHtml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* Content of a <div id="shopify-section-…"> wrapper (React renders the wrapper itself). */
export function sectionInner(html) {
  const start = html.indexOf('>') + 1;
  const end = html.lastIndexOf('</div>');
  return html.slice(start, end);
}
