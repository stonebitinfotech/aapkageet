import { Visit } from '../models/Visit.js';
import { COOKIE as SOURCE_COOKIE } from './attribution.js';
import { env } from '../config/env.js';

/*
 * Sessions for the admin dashboard (live visitors, sessions, conversion rate, funnel).
 * Every site page gets TRACKER (routes/site.js). It keeps a session id in localStorage (new after 30 minutes
 * without activity), copies it into the "ag_sid" cookie so the order made in that session can be linked to it,
 * and posts to /api/track on each page view and every 30 s while the page is visible (for "live visitors").
 */

export const TRACKER = `<script>(function(){try{
var L=localStorage,now=Date.now(),s,v=L.getItem('ag_vid');
function id(){return (now.toString(36)+Math.random().toString(36).slice(2,10)).slice(0,20)}
if(!v){v=id();L.setItem('ag_vid',v)}
try{s=JSON.parse(L.getItem('ag_sess')||'null')}catch(e){}
if(!s||now-s.t>1800000)s={id:id(),t:now};
function send(type){s.t=Date.now();L.setItem('ag_sess',JSON.stringify(s));
document.cookie='ag_sid='+s.id+';path=/;max-age=1800;samesite=lax';
var b=JSON.stringify({sid:s.id,vid:v,type:type,path:location.pathname,ref:document.referrer});
if(navigator.sendBeacon)navigator.sendBeacon('/api/track',new Blob([b],{type:'application/json'}));
else fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:b,keepalive:true});}
send('view');
setInterval(function(){if(document.visibilityState==='visible')send('ping')},30000);
}catch(e){}})();</script>`;

export function injectTracker(html) {
  const i = html.lastIndexOf('</body>');
  return i === -1 ? html + TRACKER : `${html.slice(0, i)}${TRACKER}\n${html.slice(i)}`;
}

const ID = /^[a-z0-9]{8,24}$/i;
const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp|pingdom|monitor|curl|wget|python|node-fetch/i;
const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };

/* Where the session came from: the ad click remembered in the last 30 minutes, else the referring website. */
function sourceOf(req, ref) {
  try {
    const ad = JSON.parse(req.cookies?.[SOURCE_COOKIE] || 'null');
    if (ad?.source && Date.now() - new Date(ad.clickedAt).getTime() < 1800000) return { source: ad.source, medium: ad.medium || 'paid' };
  } catch { /* broken cookie */ }
  const from = host(ref);
  if (from && from !== host(env.siteUrl)) return { source: from, medium: 'referral' };
  return { source: 'direct', medium: 'direct' };
}

/* POST /api/track { sid, vid, type: 'view' | 'ping', path, ref } */
export async function track(req, res) {
  res.status(204).end(); // answer at once: the browser does not wait for this
  try {
    const { sid, vid, type, path, ref } = req.body || {};
    const ua = req.get('user-agent') || '';
    if (!ID.test(sid || '') || !ID.test(vid || '') || BOT.test(ua) || !ua) return;
    const page = String(path || '/').slice(0, 200);
    const now = new Date();
    const set = { lastSeen: now, lastPath: page };
    if (/^\/(create-song|checkout)/.test(page)) set.reachedForm = true;
    await Visit.updateOne(
      { sid },
      {
        $set: set,
        $inc: { pageviews: type === 'view' ? 1 : 0 },
        $setOnInsert: { vid, startedAt: now, landing: page, device: /mobi|android|iphone|ipad/i.test(ua) ? 'mobile' : 'desktop', ...sourceOf(req, ref) },
      },
      { upsert: true },
    );
  } catch (error) {
    if (error?.code !== 11000) console.error('track:', error.message); // 11000: two first requests at once
  }
}

/* Order made / paid in a session (cookie ag_sid) → funnel steps. */
export const sessionOf = (req) => (ID.test(req.cookies?.ag_sid || '') ? req.cookies.ag_sid : undefined);
export function markSession(sid, field) {
  if (sid) Visit.updateOne({ sid }, { $set: { [field]: true } }).catch(() => {});
}
