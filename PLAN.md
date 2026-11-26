# aapkageet.in — backend + admin panel plan

Stack: Node.js (ES modules) + Express + MongoDB (Mongoose) · React admin panel (in this Vite project, `/admin`)
Hosting: Hostinger VPS — Node (PM2) behind Nginx, MongoDB on the VPS, uploads on disk.

## Phase 1 — Backend foundation  ✅ done
- [x] `server/` folder, ES modules, standard structure (config, models, controllers, routes, middleware, services, utils, scripts)
- [x] Config from `.env` (port, Mongo URL, JWT secret, encryption key, site URL)
- [x] MongoDB connection, models: Admin user, Settings, Page (sections), Product, News, Order, Enquiry, Discount, Media
- [x] Security: helmet, CORS, rate limits on login/forms, JWT in httpOnly cookie, bcrypt passwords, secrets encrypted in DB
- [x] One list helper for every admin table: pagination, column sorting, search, filters, bulk delete
- [x] Admin auth: login, logout, me, change password; roles (admin / editor)
- [x] Admin CRUD APIs: products, news, orders, enquiries, discounts, users, media (+ bulk delete)
- [x] Settings API: site name, logo, favicon, colours, contact/social, SEO defaults, Razorpay keys, SMTP
- [x] Page content API: every page → sections → editable fields (texts, images, links) + advanced HTML/CSS/JS
- [x] Public APIs used by the site: contact form (saved + emailed), discount codes, create order + Razorpay order, verify payment, Razorpay webhook
- [x] Seed script: import all current pages/sections, 6 products, policies, first admin user
- [x] Dashboard stats: revenue, orders, enquiries, top products, recent activity

## Phase 2 — Admin panel (React, site colour palette)  ✅ done
- [x] Layout: collapsible sidebar, top bar, fully responsive (mobile drawer)
- [x] Reusable data table: sorting, search, pagination, bulk select, bulk delete, row delete, status filters
- [x] Dashboard: KPI cards, revenue chart, latest orders & enquiries
- [x] Orders (detail view, status change, payment info), Enquiries (read/unread, reply via email)
- [x] Products: add / edit / delete, images, price, compare price, stock, slug, meta title/description, status
- [x] News: add / edit / delete, rich text, cover image, slug, meta title/description, publish date, status
- [x] Pages: list of all pages → sections → simple field editor (text/image/link) + advanced code tab + page SEO
- [x] Settings: general, branding (logo, favicon), SEO, payments (Razorpay keys, test/live), email (SMTP), social links
- [x] Media library (upload, pick, delete)
- [x] Users & roles, change password, activity log

## Phase 3 — Connect the website to the backend
- [x] Express serves the built site; injects page content, SEO meta, logo/favicon from the database
- [x] Product & news pages by slug (slug changes keep old URL redirects)
- [x] Checkout → Razorpay, order confirmation page, emails to customer and admin
- [x] Contact form → saved enquiry + email (nodemailer)
- [x] News list + article pages, sitemap.xml and robots.txt from the database
- [ ] Optional: collection & search result grids built from the database (so new products appear there too)

## Phase 4 — Deploy on Hostinger VPS
- [ ] Nginx config (domain, SSL with Let's Encrypt, gzip, static caching), PM2 process, MongoDB auth + backups
- [ ] Deployment guide in README

## Suggested extras (included where cheap)
- Order invoice PDF / CSV export, low-stock and new-order email alerts, Razorpay webhook for reliable payment status,
  redirects manager for changed slugs, activity log, daily Mongo backup script.
