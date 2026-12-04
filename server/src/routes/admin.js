import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/errors.js';
import { upload } from '../middleware/upload.js';
import { mountCrud } from '../controllers/crud.js';
import * as auth from '../controllers/authController.js';
import * as r from '../controllers/resources.js';
import * as settings from '../controllers/settingsController.js';
import * as pages from '../controllers/pagesController.js';
import { dashboard, live } from '../controllers/dashboardController.js';
import { uploadMedia } from '../controllers/mediaController.js';

const router = Router();
const adminOnly = requireRole('admin');

/* auth */
router.post('/auth/login', loginLimiter, auth.login);
router.post('/auth/logout', auth.logout);
router.use(requireAuth);
router.get('/auth/me', auth.me);
router.put('/auth/password', auth.changePassword);

/* dashboard */
router.get('/dashboard', dashboard);
router.get('/dashboard/live', live);

/* content (admins and editors) */
mountCrud(router, '/products', r.products);
mountCrud(router, '/news', r.news);
mountCrud(router, '/media', r.media, { only: ['list', 'get', 'update', 'remove', 'bulkRemove'] });
router.post('/media', upload.array('files', 20), uploadMedia);

router.get('/pages', pages.listPages);
router.get('/pages/:pageId', pages.getPage);
router.put('/pages/:pageId', pages.updatePageMeta);
router.put('/pages/:pageId/sections/:key/fields', pages.updateSectionFields);
router.put('/pages/:pageId/sections/:key/visible', pages.setSectionVisible);
router.post('/pages/:pageId/sections/:key/reset', pages.resetSection);
router.get('/pages/:pageId/sections/:key/code', adminOnly, pages.getSectionCode);
router.put('/pages/:pageId/sections/:key/code', adminOnly, pages.updateSectionCode);

/* sales & messages */
mountCrud(router, '/orders', r.orders, { only: ['list', 'get', 'update', 'remove', 'bulkRemove'] });
mountCrud(router, '/enquiries', r.enquiries, { only: ['list', 'get', 'update', 'remove', 'bulkRemove'] });
mountCrud(router, '/discounts', r.discounts);

/* admins only */
router.get('/settings', adminOnly, settings.getAdminSettings);
router.put('/settings', adminOnly, settings.updateSettings);
router.post('/settings/test-email', adminOnly, settings.sendTestEmail);
router.post('/settings/test-meta', adminOnly, settings.sendMetaTestEvent);
router.use('/users', adminOnly);
mountCrud(router, '/users', r.users);
mountCrud(router, '/activity', r.activity, { only: ['list'] });

export default router;
