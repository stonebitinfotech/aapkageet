import { Order } from '../models/Order.js';
import { Enquiry } from '../models/Enquiry.js';
import { Product } from '../models/Product.js';
import { News } from '../models/News.js';
import { Activity } from '../models/Activity.js';
import { asyncHandler } from '../utils/http.js';

const PAID = ['paid', 'processing', 'delivered'];

export const dashboard = asyncHandler(async (req, res) => {
  const days = Math.min(365, Math.max(7, parseInt(req.query.days, 10) || 30));
  const since = new Date(Date.now() - days * 86400000);

  const [revenue, ordersByStatus, daily, topProducts, newEnquiries, totals, recentOrders, recentEnquiries, recentActivity] = await Promise.all([
    Order.aggregate([{ $match: { status: { $in: PAID }, createdAt: { $gte: since } } }, { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } }]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { status: { $in: PAID }, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+05:30' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { status: { $in: PAID }, createdAt: { $gte: since } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.title', quantity: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } },
      { $sort: { revenue: -1 } }, { $limit: 5 },
    ]),
    Enquiry.countDocuments({ status: 'new' }),
    Promise.all([Order.countDocuments(), Product.countDocuments({ status: 'active' }), News.countDocuments({ status: 'published' }), Enquiry.countDocuments()]),
    Order.find().sort({ createdAt: -1 }).limit(6).select('number email total status createdAt').lean(),
    Enquiry.find().sort({ createdAt: -1 }).limit(6).select('name email message status createdAt').lean(),
    Activity.find().sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  // paid orders per ad (Meta "URL parameters": source / campaign / ad set / ad); no tags = direct or older orders
  const byAd = await Order.aggregate([
    { $match: { status: { $in: PAID }, createdAt: { $gte: since } } },
    { $group: {
      _id: { source: '$attribution.source', medium: '$attribution.medium', campaign: '$attribution.campaign', adset: '$attribution.term', ad: '$attribution.content', adId: '$attribution.adId' },
      orders: { $sum: 1 }, revenue: { $sum: '$total' },
    } },
    { $sort: { revenue: -1 } }, { $limit: 25 },
  ]);

  res.json({
    days,
    revenue: revenue[0]?.total || 0,
    paidOrders: revenue[0]?.count || 0,
    averageOrder: revenue[0] ? Math.round(revenue[0].total / revenue[0].count) : 0,
    ordersByStatus: Object.fromEntries(ordersByStatus.map((s) => [s._id, s.count])),
    daily,
    topProducts,
    byAd: byAd.map(({ _id, ...n }) => ({ ..._id, ...n })),
    newEnquiries,
    totals: { orders: totals[0], products: totals[1], news: totals[2], enquiries: totals[3] },
    recentOrders,
    recentEnquiries,
    recentActivity,
  });
});
