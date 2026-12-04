import { env } from '../config/env.js';

/*
 * Which ad (or other source) a visitor came from, so every order can show it.
 *
 * Meta ads add their "URL parameters" to the link (Admin → Settings → Ads tracking shows the text to paste):
 *   utm_source={{site_source_name}}&utm_medium=paid&utm_campaign={{campaign.name}}&utm_term={{adset.name}}
 *   &utm_content={{ad.name}}&utm_id={{campaign.id}}&ad_id={{ad.id}}&adset_id={{adset.id}}
 * and Meta always adds fbclid. When a page is opened with any of these, they are kept in the first-party
 * cookie "ag_src" for 30 days (a newer ad click replaces an older one: last click wins), and copied onto
 * the order when it is created.
 */

export const COOKIE = 'ag_src';
const DAYS = 30;

/* address parameter → field saved on the order */
const PARAMS = {
  utm_source: 'source', utm_medium: 'medium', utm_campaign: 'campaign', utm_term: 'term', utm_content: 'content',
  utm_id: 'campaignId', campaign_id: 'campaignId', adset_id: 'adsetId', ad_id: 'adId', fbclid: 'fbclid', gclid: 'gclid',
};
export const FIELDS = [...new Set(Object.values(PARAMS)), 'landingPage', 'referrer', 'clickedAt'];

const short = (v, max = 300) => String(Array.isArray(v) ? v[0] : v ?? '').trim().slice(0, max);
const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };

/* Called for every website page request (routes/site.js). Never throws: tracking must not break a page. */
export function rememberSource(req, res) {
  try {
    const found = {};
    for (const [param, field] of Object.entries(PARAMS)) {
      const value = short(req.query?.[param], 500);
      if (value) found[field] = value;
    }
    const referrer = host(req.get('referer') || '');
    const external = referrer && referrer !== host(env.siteUrl);
    const known = req.cookies?.[COOKIE];

    let data;
    if (Object.keys(found).length) {
      // an ad / tagged link: a click with only fbclid (no utm_*) is still Facebook or Instagram
      if (!found.source && found.fbclid) found.source = /instagram/.test(referrer) ? 'ig' : 'fb';
      if (!found.source && found.gclid) found.source = 'google';
      data = { ...found, referrer: external ? referrer : undefined };
    } else if (external && !known) {
      // first visit from another website without tags (Google search, an Instagram bio link…)
      data = { source: referrer, medium: 'referral', referrer };
    } else {
      return;
    }
    data.landingPage = short(req.path, 200);
    data.clickedAt = new Date().toISOString();
    res.cookie(COOKIE, JSON.stringify(data), { maxAge: DAYS * 86400000, sameSite: 'lax', secure: env.isProduction, httpOnly: true, path: '/' });
  } catch { /* ignore */ }
}

/* Saved on the order: where the customer came from + what Meta's Conversions API needs later
   (the payment may be confirmed by Razorpay's webhook, where the customer's browser is not there). */
export function sourceFromRequest(req) {
  let saved = {};
  try { saved = JSON.parse(req.cookies?.[COOKIE] || '{}') || {}; } catch { /* broken cookie */ }
  const attribution = {};
  for (const field of FIELDS) if (saved[field]) attribution[field] = field === 'clickedAt' ? new Date(saved[field]) : short(saved[field], 500);
  if (attribution.clickedAt && Number.isNaN(attribution.clickedAt.getTime())) delete attribution.clickedAt;

  // _fbc / _fbp are set by the Meta Pixel; if the Pixel was blocked, the click id kept above still works
  const fbc = short(req.cookies?._fbc, 500)
    || (attribution.fbclid ? `fb.1.${attribution.clickedAt?.getTime() || Date.now()}.${attribution.fbclid}` : '');
  const tracking = {
    fbp: short(req.cookies?._fbp, 200) || undefined,
    fbc: fbc || undefined,
    ip: short(req.ip, 100) || undefined,
    userAgent: short(req.get('user-agent'), 500) || undefined,
  };
  return { attribution, tracking };
}
