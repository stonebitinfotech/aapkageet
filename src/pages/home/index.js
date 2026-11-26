/* / — generated from the original page; edit the section folders, not this list. */
import s_sg_home_hero from './sections/01-sg-home-hero';
import s_custom_liquid_8v98q8 from './sections/02-custom-liquid-8v98q8';
import s_featured_collection from './sections/03-featured-collection';
import s_sg_home_more from './sections/04-sg-home-more';
import s_rich_text_xmk4ec from './sections/05-rich-text-xmk4ec';
import site_footer from '../../sections/site-footer';
import theme_footer from '../../sections/theme-footer';

const nodes = [
  { tag: "a", attrs: {"class": "skip-to-content-link button visually-hidden", "href": "#MainContent"}, html: "\n      Skip to content\n    " },
  { tag: "main", attrs: {"id": "MainContent", "class": "content-for-layout focus-none", "role": "main", "tabindex": "-1", "data-template": "index"}, children: [
    { tag: "section", attrs: {"id": "shopify-section-template--28565731639396__sg_home_hero", "class": "shopify-section section"}, section: s_sg_home_hero },
    { tag: "section", attrs: {"id": "shopify-section-template--28565731639396__custom_liquid_8V98Q8", "class": "shopify-section section"}, section: s_custom_liquid_8v98q8 },
    { tag: "section", attrs: {"id": "shopify-section-template--28565731639396__featured_collection", "class": "shopify-section section"}, section: s_featured_collection },
    { tag: "section", attrs: {"id": "shopify-section-template--28565731639396__sg_home_more", "class": "shopify-section section"}, section: s_sg_home_more },
    { tag: "section", attrs: {"id": "shopify-section-template--28565731639396__rich_text_xmK4ec", "class": "shopify-section section"}, section: s_rich_text_xmk4ec }
  ] },
  { tag: "section", attrs: {"id": "shopify-section-sections--28565727576164__custom_liquid_iRTB4d", "class": "shopify-section shopify-section-group-footer-group section"}, section: site_footer },
  { tag: "div", attrs: {"id": "shopify-section-sections--28565727576164__footer", "class": "shopify-section shopify-section-group-footer-group"}, section: theme_footer },
  { tag: "ul", attrs: {"hidden": ""}, html: "\n      <li id=\"a11y-refresh-page-message\">Choosing a selection results in a full page refresh.</li>\n      <li id=\"a11y-new-window-message\">Opens in a new window.</li>\n    " }
];

export default {
  id: "home",
  nodes,
  tailScripts: [
   {
    "id": "tail1",
    "code": "\n      window.shopUrl = 'https://aapkageet.in';\n      window.routes = {\n        cart_add_url: '/cart/add',\n        cart_change_url: '/cart/change',\n        cart_update_url: '/cart/update',\n        cart_url: '/cart',\n        predictive_search_url: '/search/suggest',\n      };\n\n      window.cartStrings = {\n        error: `There was an error while updating your cart. Please try again.`,\n        quantityError: `You can only add [quantity] of this item to your cart.`,\n      };\n\n      window.variantStrings = {\n        addToCart: `Add to cart`,\n        soldOut: `Sold out`,\n        unavailable: `Unavailable`,\n        unavailable_with_option: `[value] - Unavailable`,\n      };\n\n      window.quickOrderListStrings = {\n        itemsAdded: `[quantity] items added`,\n        itemAdded: `[quantity] item added`,\n        itemsRemoved: `[quantity] items removed`,\n        itemRemoved: `[quantity] item removed`,\n        viewCart: `View cart`,\n        each: `[money]/ea`,\n        min_error: `This item has a minimum of [min]`,\n        max_error: `This item has a maximum of [max]`,\n        step_error: `You can only add this item in increments of [step]`,\n      };\n\n      window.accessibilityStrings = {\n        imageAvailable: `Image [index] is now available in gallery view`,\n        shareSuccess: `Link copied to clipboard`,\n        pauseSlideshow: `Pause slideshow`,\n        playSlideshow: `Play slideshow`,\n        recipientFormExpanded: `Gift card recipient form expanded`,\n        recipientFormCollapsed: `Gift card recipient form collapsed`,\n        countrySelectorSearchCount: `[count] countries/regions found`,\n      };\n    "
   }
  ],
};
