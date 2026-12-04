/* Prices are stored in paise (59900 = ₹599). */
export const rupees = (paise) =>
  paise == null || paise === '' ? '—' : `₹${(Number(paise) / 100).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const toPaise = (value) => (value === '' || value == null ? null : Math.round(parseFloat(value) * 100));
export const toRupeeInput = (paise) => (paise == null || paise === '' ? '' : String(Number(paise) / 100));

export const date = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const dateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—');

export function timeAgo(d) {
  const s = Math.round((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return date(d);
}

export const bytes = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export const slugify = (text) => String(text || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);

/* status → badge colour */
const TONE = {
  paid: 'ok', delivered: 'ok', active: 'ok', published: 'ok', replied: 'ok', true: 'ok',
  pending: 'warn', processing: 'info', draft: 'warn', new: 'wine', read: 'info',
  cancelled: 'bad', failed: 'bad', refunded: 'bad', archived: '', closed: '', false: '',
};
export const tone = (status) => TONE[String(status)] ?? '';
export const titleCase = (s) => String(s ?? '').replace(/^./, (c) => c.toUpperCase());

/* Where an order came from (order.attribution, filled from the ad link's URL parameters). */
export function sourceName(source) {
  const s = String(source || '').toLowerCase();
  if (!s) return '';
  if (s === 'fb' || s.includes('facebook')) return 'Facebook';
  if (s === 'ig' || s.includes('instagram')) return 'Instagram';
  if (s === 'msg' || s.includes('messenger')) return 'Messenger';
  if (s === 'an') return 'Audience Network';
  return source;
}
export const isPaidAd = (a) => Boolean(a && (a.adId || a.fbclid || a.gclid || /paid|cpc|ads?$/i.test(a.medium || '')));
