import { cartSectionInner, CART_ITEMS_ID, CART_FOOTER_ID } from './cart';
import { collectionSection, searchSection } from './listing';
import { sectionInner } from './dom';

/*
 * Pages whose content depends on the visitor (the server used to render them per request):
 *   cart page     → the items in this browser's cart
 *   search page   → results for ?q=…
 *   collections   → ?sort_by=… / ?filter.v.… in the address
 */

const LISTING_PARAMS = /(?:^|&)(?:sort_by|filter\.)/;

function render(kind) {
  const params = new URLSearchParams(window.location.search);
  switch (kind) {
    case 'cart-items':
      return cartSectionInner(CART_ITEMS_ID);
    case 'cart-footer':
      return cartSectionInner(CART_FOOTER_ID);
    case 'grid':
      if (!LISTING_PARAMS.test(params.toString())) return null;
      return sectionInner(collectionSection(window.location.pathname.replace(/\/$/, ''), params));
    case 'search': {
      const q = params.get('q');
      if (!q) return null;
      const { html, count } = searchSection(q, params);
      document.title = count
        ? `Search: ${count} ${count === 1 ? 'result' : 'results'} found for "${q}" – aapkageet.in | Operated by PSP Ventures`
        : `Search: No results found for "${q}" – aapkageet.in | Operated by PSP Ventures`;
      return sectionInner(html);
    }
    default:
      return null;
  }
}

export function prepareDynamic(nodes) {
  return nodes.map((node) => {
    if (node.children) return { ...node, children: prepareDynamic(node.children) };
    if (!node.dynamic) return node;
    const html = render(node.dynamic);
    if (html == null) return node;
    // the section's own scripts still run (they are appended after the content)
    return { ...node, section: { html, scripts: node.section.scripts } };
  });
}
