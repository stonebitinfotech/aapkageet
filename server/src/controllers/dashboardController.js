import { Order } from '../models/Order.js';
import { Enquiry } from '../models/Enquiry.js';
import { Product } from '../models/Product.js';
import { News } from '../models/News.js';
import { Activity } from '../models/Activity.js';
import { Visit } from '../models/Visit.js';
import { asyncHandler } from '../utils/http.js';

const PAID = ['paid', 'processing', 'delivered'];
const DAY = 86400000;
const TZ = '+05:30'; // the shop's days and hours are Indian time

/* "2026-12-05" ↔ midnight in India */
const istMidnight = (ymd) => new Date(`${ymd}T00:00:00${TZ}`);
const istDate = (d) => new Date(d.getTime() + 5.5 * 3600000).toISOString().slice(0, 10);
const validYmd = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '') && !Number.isNaN(istMidnight(v).getTime());

/*
 * Period asked for: ?range=today | yesterday | 7 | 30 | 90 | 365 | custom (&from=YYYY-MM-DD&to=YYYY-MM-DD, both days included).
 * The previous period is the same days just before it (today → yesterday until the same time), for the % change.
 */
function period(q) {
  const now = new Date();
  const today = istMidnight(istDate(now));
  let start; let end; let range = String(q.range || '');
  if (range === 'custom' && validYmd(q.from) && validYmd(q.to)) {
    const [a, b] = q.from <= q.to ? [q.from, q.to] : [q.to, q.from];
    start = istMidnight(a);
    end = new Date(Math.min(istMidnight(b).getTime() + DAY, Math.max(now.getTime(), istMidnight(a).getTime() + 1)));
    if ((end - start) / DAY > 731) start = new Date(end.getTime() - 731 * DAY);
  } else if (range === 'today') {
    start = today; end = now;
  } else if (range === 'yesterday') {
    start = new Date(today.getTime() - DAY); end = today;
  } else {
    const days = [7, 30, 90, 365].includes(Number(range)) ? Number(range) : [7, 30, 90, 365].includes(Number(q.days)) ? Number(q.days) : 30;
    range = String(days);
    start = new Date(today.getTime() - (days - 1) * DAY); end = now;
  }
  const days = Math.max(1, Math.ceil((end - start) / DAY - 1e-9));
  const shift = days * DAY;
  return { range, start, end, days, prevStart: new Date(start.getTime() - shift), prevEnd: new Date(end.getTime() - shift), hourly: days === 1 };
}

/* Chart points: one per hour (single day) or per day, same count for this and the previous period. */
function buckets(p, from) {
  if (p.hourly) return [...Array(24)].map((_, h) => ({ key: String(h).padStart(2, '0'), label: `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}` }));
  return [...Array(p.days)].map((_, i) => {
    const d = new Date(from.getTime() + i * DAY);
    return { key: istDate(d), label: new Date(`${istDate(d)}T12:00:00${TZ}`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }) };
  });
}

async function seriesFor(p, from, to) {
  const format = p.hourly ? '%H' : '%Y-%m-%d';
  const [sales, sessions] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $in: PAID }, createdAt: { $gte: from, $lt: to } } },
      { $group: { _id: { $dateToString: { format, date: '$createdAt', timezone: TZ } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
    ]),
    Visit.aggregate([
      { $match: { startedAt: { $gte: from, $lt: to } } },
      { $group: { _id: { $dateToString: { format, date: '$startedAt', timezone: TZ } }, sessions: { $sum: 1 } } },
    ]),
  ]);
  const s = new Map(sales.map((x) => [x._id, x]));
  const v = new Map(sessions.map((x) => [x._id, x]));
  return buckets(p, from).map((b) => ({ ...b, revenue: s.get(b.key)?.revenue || 0, orders: s.get(b.key)?.orders || 0, sessions: v.get(b.key)?.sessions || 0 }));
}

async function totalsFor(from, to) {
  const [sales, visits] = await Promise.all([
    Order.aggregate([{ $match: { status: { $in: PAID }, createdAt: { $gte: from, $lt: to } } }, { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }]),
    Visit.aggregate([
      { $match: { startedAt: { $gte: from, $lt: to } } },
      { $group: {
        _id: null, sessions: { $sum: 1 }, visitors: { $addToSet: '$vid' },
        reachedForm: { $sum: { $cond: ['$reachedForm', 1, 0] } }, startedPayment: { $sum: { $cond: ['$startedPayment', 1, 0] } }, converted: { $sum: { $cond: ['$converted', 1, 0] } },
      } },
      { $project: { _id: 0, sessions: 1, visitors: { $size: '$visitors' }, reachedForm: 1, startedPayment: 1, converted: 1 } },
    ]),
  ]);
  const t = { revenue: 0, orders: 0, sessions: 0, visitors: 0, reachedForm: 0, startedPayment: 0, converted: 0, ...sales[0], ...visits[0] };
  delete t._id;
  t.averageOrder = t.orders ? Math.round(t.revenue / t.orders) : 0;
  t.conversionRate = t.sessions ? Math.min(100, (t.converted / t.sessions) * 100) : 0; // % of sessions that ended in a paid order
  return t;
}

export const dashboard = asyncHandler(async (req, res) => {
  const p = period(req.query);
  const inRange = { $gte: p.start, $lt: p.end };

  const [current, previous, series, previousSeries, sources, ordersByStatus, topProducts, byAd, newEnquiries, totals, recentOrders, recentEnquiries, recentActivity] = await Promise.all([
    totalsFor(p.start, p.end),
    totalsFor(p.prevStart, p.prevEnd),
    seriesFor(p, p.start, p.end),
    seriesFor(p, p.prevStart, p.prevEnd),
    Visit.aggregate([
      { $match: { startedAt: inRange } },
      { $group: { _id: { source: '$source', medium: '$medium' }, sessions: { $sum: 1 }, converted: { $sum: { $cond: ['$converted', 1, 0] } } } },
      { $sort: { sessions: -1 } }, { $limit: 8 },
    ]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { status: { $in: PAID }, createdAt: inRange } },
      { $unwind: '$items' },
      { $group: { _id: '$items.title', quantity: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } },
      { $sort: { revenue: -1 } }, { $limit: 5 },
    ]),
    // paid orders per ad (Meta "URL parameters": source / campaign / ad set / ad); no tags = direct or older orders
    Order.aggregate([
      { $match: { status: { $in: PAID }, createdAt: inRange } },
      { $group: {
        _id: { source: '$attribution.source', medium: '$attribution.medium', campaign: '$attribution.campaign', adset: '$attribution.term', ad: '$attribution.content', adId: '$attribution.adId' },
        orders: { $sum: 1 }, revenue: { $sum: '$total' },
      } },
      { $sort: { revenue: -1 } }, { $limit: 25 },
    ]),
    Enquiry.countDocuments({ status: 'new' }),
    Promise.all([Order.countDocuments(), Product.countDocuments({ status: 'active' }), News.countDocuments({ status: 'published' }), Enquiry.countDocuments()]),
    Order.find().sort({ createdAt: -1 }).limit(6).select('number email total status createdAt').lean(),
    Enquiry.find().sort({ createdAt: -1 }).limit(6).select('name email message status createdAt').lean(),
    Activity.find().sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  res.json({
    range: p.range,
    from: istDate(p.start),
    to: istDate(new Date(p.end.getTime() - 1)),
    days: p.days,
    hourly: p.hourly,
    current,
    previous,
    series: series.map((b, i) => ({ ...b, previous: { revenue: previousSeries[i]?.revenue || 0, orders: previousSeries[i]?.orders || 0, sessions: previousSeries[i]?.sessions || 0, label: previousSeries[i]?.label } })),
    tracksSince: (await Visit.findOne().sort({ startedAt: 1 }).select('startedAt').lean())?.startedAt || null,
    sources: sources.map(({ _id, ...n }) => ({ ..._id, ...n })),
    // older fields still used by the page
    revenue: current.revenue,
    paidOrders: current.orders,
    averageOrder: current.averageOrder,
    ordersByStatus: Object.fromEntries(ordersByStatus.map((s) => [s._id, s.count])),
    topProducts,
    byAd: byAd.map(({ _id, ...n }) => ({ ..._id, ...n })),
    newEnquiries,
    totals: { orders: totals[0], products: totals[1], news: totals[2], enquiries: totals[3] },
    recentOrders,
    recentEnquiries,
    recentActivity,
  });
});

/* Visitors on the site right now (a page pings every 30 s while it is open and visible). */
export const live = asyncHandler(async (_req, res) => {
  const since = new Date(Date.now() - 3 * 60000);
  const [visitors, pages] = await Promise.all([
    Visit.distinct('vid', { lastSeen: { $gte: since } }),
    Visit.aggregate([{ $match: { lastSeen: { $gte: since } } }, { $group: { _id: '$lastPath', visitors: { $sum: 1 } } }, { $sort: { visitors: -1 } }, { $limit: 5 }]),
  ]);
  res.set('Cache-Control', 'no-store').json({ visitors: visitors.length, pages: pages.map((x) => ({ path: x._id || '/', visitors: x.visitors })), at: new Date() });
});
