# aapkageet.in — API server

Node.js (ES modules) + Express + MongoDB.

```bash
cd server
npm install
cp .env.example .env        # fill in JWT_SECRET, ENCRYPTION_KEY, ADMIN_EMAIL, ADMIN_PASSWORD
npm run seed                # imports all website pages/sections, products, settings, first admin
npm run dev                 # http://localhost:5107  (PORT in .env; production: pm2 start ecosystem.config.cjs from the project root)
```

## Structure

```
src/
  index.js            start
  app.js              Express app (security, routes, uploads, built site in production)
  config/             env, database
  models/             User, Setting, Page (sections), Product, News, Order, Enquiry, Discount, Media, Activity
  controllers/        crud.js (shared list/sort/search/paginate/bulk delete) + one file per area
  routes/             admin.js (/api/admin/*), public.js (/api/*)
  middleware/         auth (JWT cookie, roles), upload (multer), errors + rate limits
  services/           payments (Razorpay), mailer (nodemailer), contentFields (page section fields)
  utils/              slug, secrets (AES-256-GCM), listQuery, http helpers
  scripts/            seed.js, createAdmin.js
uploads/              uploaded files (served at /uploads)
```

## API

Website (public): `POST /api/contact`, `POST /api/checkout/discount`, `POST /api/checkout/order`,
`POST /api/checkout/verify`, `POST /api/webhooks/razorpay`, `GET /api/site/settings`,
`GET /api/site/pages/:pageId`, `GET /api/site/products[/:slug]`, `GET /api/site/news[/:slug]`.

Admin (login cookie): `/api/admin/auth/*`, `/dashboard`, `/products`, `/news`, `/orders`, `/enquiries`,
`/discounts`, `/media`, `/users`, `/activity`, `/settings`, `/pages/:pageId[/sections/:key/(fields|code|visible|reset)]`.
Every list accepts `?page=&limit=&sort=&order=asc|desc&q=` plus filters, and `POST …/bulk-delete { ids }`.

Razorpay keys, SMTP details, logo and favicon are set in the admin panel (Settings); secrets are stored encrypted.
In the Razorpay dashboard add the webhook `https://aapkageet.in/api/webhooks/razorpay`
(events: payment.captured, order.paid, payment.failed) with the same webhook secret.
