import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import PageRenderer, { collectSections } from '../components/PageRenderer';
import { runPageScripts } from './runPageScripts';
import { applySectionEdits } from './buildSection';
import { siteData, brandHtml } from './siteData';
import { installStorefront, enhancePage } from '../storefront';

/* Section edits and branding from the admin panel (see lib/siteData.js). */
function withSiteData(nodes) {
  return nodes.map((node) => {
    if (node.children) return { ...node, children: withSiteData(node.children) };
    if (!node.section) return node;
    const section = applySectionEdits(node.section, siteData?.sections);
    return { ...node, section: { ...section, html: brandHtml(section.html) } };
  });
}

/*
 * Starts a theme page:
 *  1. installs the storefront (cart, search, filters…) that the theme scripts talk to,
 *  2. applies the admin panel's edits, then renders the page synchronously, so the markup
 *     exists before the theme scripts that the page loads after this file,
 *  3. runs each section's scripts in their original order and position.
 */
export function boot(page) {
  installStorefront();

  let nodes = withSiteData(page.nodes);
  if (page.prepare) nodes = page.prepare(nodes);
  const root = createRoot(document.getElementById('root'));
  flushSync(() => root.render(<PageRenderer nodes={nodes} />));

  runPageScripts(collectSections(nodes).flatMap((section) => section.scripts));
  if (page.tailScripts) runPageScripts(page.tailScripts);

  enhancePage();
}
