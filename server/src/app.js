import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import siteRoutes from './routes/site.js';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from './config/env.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import { razorpayWebhook } from './controllers/publicController.js';
import { notFound, errorHandler } from './middleware/errors.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // behind Nginx on the VPS

  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    // Razorpay opens bank / UPI / card OTP pages in a popup and needs to hear back from it when the payment is done;
    // "same-origin" cut that link, so paid orders were never confirmed on the site
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    // live Razorpay checks the payment comes from the website approved in the account; "no-referrer" hid it
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }));
  app.use(cors({ origin: [env.siteUrl, ...env.corsOrigins], credentials: true }));
  app.use(compression());
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));

  // Razorpay webhook needs the raw body for its signature check
  app.post('/api/webhooks/razorpay', express.raw({ type: 'application/json' }), razorpayWebhook);

  app.use(express.json({ limit: '5mb' }));
  app.use(cookieParser());

  app.use('/uploads', express.static(env.uploadDir, { maxAge: '30d', immutable: true }));
  app.use('/api/admin', adminRoutes);
  app.use('/api', publicRoutes);
  app.use('/api', notFound);

  // Production: serve the built website — pages get their database content injected (routes/site.js)
  if (fs.existsSync(env.siteDist)) {
    app.use('/assets', express.static(path.join(env.siteDist, 'assets'), { maxAge: '7d' }));
    app.use('/bundle', express.static(path.join(env.siteDist, 'bundle'), { maxAge: '1y', immutable: true }));
    app.use(siteRoutes);
  }

  app.use(errorHandler);
  return app;
}
