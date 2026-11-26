/*
 * Data the server puts in each page (window.__SITE_DATA__): sections edited in the admin panel,
 * branding (logo, favicon), the product catalogue with current prices, and the product / article
 * shown on this page. Without the backend (plain static build) it is null and the page shows
 * its original content.
 */
export const siteData = typeof window !== 'undefined' ? window.__SITE_DATA__ || null : null;

/* Logo files of the original site, replaced by the logo set in Admin → Settings. */
const ORIGINAL_LOGOS = /\/assets\/images\/logo_HEADER_light_for_dark_2[^"')\s]*?\.png/g;

export function brandHtml(html) {
  const logo = siteData?.settings?.branding?.logo;
  return logo && !logo.includes('logo_HEADER_light_for_dark_2') ? html.replace(ORIGINAL_LOGOS, logo) : html;
}
