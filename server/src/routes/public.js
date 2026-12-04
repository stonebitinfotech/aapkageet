import { Router } from 'express';
import { formLimiter } from '../middleware/errors.js';
import * as pub from '../controllers/publicController.js';
import { publicSettings } from '../controllers/settingsController.js';
import { track } from '../services/visits.js';
import rateLimit from 'express-rate-limit';

/* Endpoints used by the website (see src/services/api.js in the site). */
const router = Router();

router.get('/health', pub.health);
// visit tracker on every site page (dashboard: live visitors, sessions); a page pings every 30 s
router.post('/track', rateLimit({ windowMs: 60000, limit: 120, standardHeaders: true, legacyHeaders: false }), track);
router.get('/site/live-orders', pub.liveOrders);
router.post('/contact', formLimiter, pub.contact);
router.post('/checkout/discount', formLimiter, pub.checkDiscount);
router.post('/checkout/order', formLimiter, pub.createOrder);
router.post('/checkout/verify', pub.verifyPayment);
router.post('/checkout/test-pay', pub.testPay); // only answers when TEST_PAYMENTS=true (never in production)

router.get('/site/settings', publicSettings);
router.get('/site/bootstrap', pub.bootstrap);
router.get('/site/pages/:pageId', pub.pageContent);
router.get('/site/products', pub.listProducts);
router.get('/site/products/:slug', pub.productBySlug);
router.get('/site/news', pub.listNews);
router.get('/site/news/:slug', pub.newsBySlug);

export default router;
