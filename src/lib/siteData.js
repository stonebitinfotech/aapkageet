/*
 * Data the server puts in each page (window.__SITE_DATA__): sections edited in the admin panel,
 * branding (logo, favicon), the product catalogue with current prices, and the product / article
 * shown on this page. Without the backend (plain static build) it is null and the page shows
 * its original content.
 */
export const siteData = typeof window !== 'undefined' ? window.__SITE_DATA__ || null : null;

/* The site's built-in AapkaGeet logo files, replaced by the logos set in Admin → Settings
 * ("Logo" on light backgrounds, "Logo for dark backgrounds" on the dark footers). */
const DEFAULT_LOGOS = [
  [/\/assets\/images\/aapkageet_logo_light(?:-w\d+)?\.png/g, 'logoDark'],
  [/\/assets\/images\/aapkageet_logo(?:-w\d+)?\.png/g, 'logo'],
];

export function brandHtml(html) {
  const branding = siteData?.settings?.branding || {};
  return DEFAULT_LOGOS.reduce((out, [pattern, key]) => {
    const custom = branding[key];
    return custom && !custom.startsWith('/assets/images/aapkageet_logo') ? out.replace(pattern, custom) : out;
  }, html);
}
