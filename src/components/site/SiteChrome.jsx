import { useEffect, useRef } from 'react';
import siteFooter from '../../sections/site-footer';
import { applySectionEdits } from '../../lib/buildSection';
import { siteData, brandHtml } from '../../lib/siteData';
import { runPageScripts } from '../../lib/runPageScripts';
import { cartJson } from '../../storefront/cart';
import './site.css';

const DEFAULT_LOGO = '/assets/images/logo_HEADER_light_for_dark_2-w260.png';
const NAV = [['/', 'Home'], ['/collections/all', 'All products'], ['/products/personalised-song-aapki-kahani-aapka-geet-❤️', 'Songaro Songs'], ['/blogs/news', 'News'], ['/pages/contact', 'Contact']];

/* Header + the website's own footer section, for pages built in React (product, news, thank-you). */
export default function SiteChrome({ children }) {
  const footer = useRef(null);
  const section = applySectionEdits(siteFooter, siteData?.sections);
  const logo = siteData?.settings?.branding?.logo || DEFAULT_LOGO;
  const count = cartJson().item_count;

  useEffect(() => { if (footer.current) runPageScripts(section.scripts); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="st">
      <header className="st-head">
        <div className="st-wrap st-head-in">
          <a href="/" className="st-logo" aria-label={siteData?.settings?.general?.siteName || 'Home'}><img src={logo} alt="" /></a>
          <nav className="st-nav" aria-label="Main">
            {NAV.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <a href="/cart" className="st-cart" aria-label={`Cart, ${count} items`}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0" /></svg>
            {count > 0 && <span>{count}</span>}
          </a>
        </div>
      </header>
      <main className="st-main" id="MainContent">{children}</main>
      <section ref={footer} className="shopify-section shopify-section-group-footer-group section" dangerouslySetInnerHTML={{ __html: brandHtml(section.html) }} />
    </div>
  );
}
