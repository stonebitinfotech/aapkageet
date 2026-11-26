/*
 * Renders a page from its node list (src/pages/<page>/index.js).
 *
 * A node is one top-level element of the original page:
 *   { tag, attrs, html }            element whose content is fixed HTML
 *   { tag, attrs, section }         a theme section (HTML + its scripts, see lib/buildSection)
 *   { tag, attrs, children: [...] } element that contains other nodes (<main>)
 */

const REACT_ATTR = { class: 'className', tabindex: 'tabIndex', for: 'htmlFor' };

/* "max-width: 290px; --animation-order: 1" → { maxWidth: '290px', '--animation-order': '1' } */
function styleObject(text) {
  const style = {};
  for (const rule of text.split(';')) {
    const at = rule.indexOf(':');
    if (at < 0) continue;
    const prop = rule.slice(0, at).trim();
    const key = prop.startsWith('--') ? prop : prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    style[key] = rule.slice(at + 1).trim();
  }
  return style;
}

function toProps(attrs = {}) {
  const props = {};
  for (const [name, value] of Object.entries(attrs)) {
    const key = REACT_ATTR[name] || name;
    if (name === 'hidden') props.hidden = true;
    else if (name === 'style') props.style = styleObject(value);
    else props[key] = value;
  }
  return props;
}

function Node({ node }) {
  const Tag = node.tag;
  const props = toProps(node.attrs);

  if (node.children) {
    return (
      <Tag {...props}>
        {node.children.map((child, i) => (
          <Node key={i} node={child} />
        ))}
      </Tag>
    );
  }
  const html = node.section ? node.section.html : node.html;
  return <Tag {...props} dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function PageRenderer({ nodes }) {
  return nodes.map((node, i) => <Node key={i} node={node} />);
}

/* Every section in page order, so their scripts can run in the original order. */
export function collectSections(nodes) {
  return nodes.flatMap((node) =>
    node.children ? collectSections(node.children) : node.section ? [node.section] : [],
  );
}
