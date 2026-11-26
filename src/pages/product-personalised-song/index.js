/* /products/personalised-song-aapki-kahani-aapka-geet-❤️ — generated from the original page; edit the section folders, not this list. */
import { joinSections } from '../../lib/buildSection';
import main00 from './sections/main/00-shell-top';
import main01 from './sections/main/01-hero';
import main02 from './sections/main/02-hero-enhancements';
import main03 from './sections/main/03-product-form';
import main04 from './sections/main/04-offer-panel';
import main05 from './sections/main/05-order-form-styling';
import main06 from './sections/main/06-song-player';
import main07 from './sections/main/07-occasions';
import main08 from './sections/main/08-deliveries';
import main09 from './sections/main/09-marquee-top';
import main10 from './sections/main/10-how-it-works';
import main11 from './sections/main/11-reactions';
import main12 from './sections/main/12-marquee-bottom';
import main13 from './sections/main/13-live-updates';
import main14 from './sections/main/14-how-it-arrives';
import main15 from './sections/main/15-page-tweaks';
import main16 from './sections/main/16-comparison';
import main17 from './sections/main/17-story';
import main18 from './sections/main/18-proof-counter';
import main19 from './sections/main/19-faq';
import main20 from './sections/main/20-view-details';
import main21 from './sections/main/99-shell-bottom';
const mainSection = joinSections([main00, main01, main02, main03, main04, main05, main06, main07, main08, main09, main10, main11, main12, main13, main14, main15, main16, main17, main18, main19, main20, main21]);
import site_footer from '../../sections/site-footer';
import theme_footer from '../../sections/theme-footer';

const nodes = [
  { tag: "a", attrs: {"class": "skip-to-content-link button visually-hidden", "href": "#MainContent"}, html: "\n      Skip to content\n    " },
  { tag: "main", attrs: {"id": "MainContent", "class": "content-for-layout focus-none", "role": "main", "tabindex": "-1", "data-template": "product"}, children: [
    { tag: "section", attrs: {"id": "shopify-section-template--28565731803236__main", "class": "shopify-section section"}, section: mainSection }
  ] },
  { tag: "section", attrs: {"id": "shopify-section-sections--28565727576164__custom_liquid_iRTB4d", "class": "shopify-section shopify-section-group-footer-group section"}, section: site_footer },
  { tag: "div", attrs: {"id": "shopify-section-sections--28565727576164__footer", "class": "shopify-section shopify-section-group-footer-group"}, section: theme_footer },
  { tag: "ul", attrs: {"hidden": ""}, html: "\n      <li id=\"a11y-refresh-page-message\">Choosing a selection results in a full page refresh.</li>\n      <li id=\"a11y-new-window-message\">Opens in a new window.</li>\n    " }
];

export default {
  id: "product-personalised-song",
  nodes,
  tailScripts: [
   {
    "id": "tail1",
    "code": "\n      window.shopUrl = 'https://aapkageet.in';\n      window.routes = {\n        cart_add_url: '/cart/add',\n        cart_change_url: '/cart/change',\n        cart_update_url: '/cart/update',\n        cart_url: '/cart',\n        predictive_search_url: '/search/suggest',\n      };\n\n      window.cartStrings = {\n        error: `There was an error while updating your cart. Please try again.`,\n        quantityError: `You can only add [quantity] of this item to your cart.`,\n      };\n\n      window.variantStrings = {\n        addToCart: `Add to cart`,\n        soldOut: `Sold out`,\n        unavailable: `Unavailable`,\n        unavailable_with_option: `[value] - Unavailable`,\n      };\n\n      window.quickOrderListStrings = {\n        itemsAdded: `[quantity] items added`,\n        itemAdded: `[quantity] item added`,\n        itemsRemoved: `[quantity] items removed`,\n        itemRemoved: `[quantity] item removed`,\n        viewCart: `View cart`,\n        each: `[money]/ea`,\n        min_error: `This item has a minimum of [min]`,\n        max_error: `This item has a maximum of [max]`,\n        step_error: `You can only add this item in increments of [step]`,\n      };\n\n      window.accessibilityStrings = {\n        imageAvailable: `Image [index] is now available in gallery view`,\n        shareSuccess: `Link copied to clipboard`,\n        pauseSlideshow: `Pause slideshow`,\n        playSlideshow: `Play slideshow`,\n        recipientFormExpanded: `Gift card recipient form expanded`,\n        recipientFormCollapsed: `Gift card recipient form collapsed`,\n        countrySelectorSearchCount: `[count] countries/regions found`,\n      };\n    "
   }
  ],
};
