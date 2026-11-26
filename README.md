# Shop Online Products — React site

React (Vite) version of shoponlineproducts.store. Every page, image, video, song, font,
stylesheet and script is inside this project; nothing is loaded from the old store.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # static site in dist/
npm run preview   # serve dist/ locally
```

## Pages

| URL | Folder |
| --- | --- |
| `/` | `src/pages/home` |
| `/products/<handle>` (6 products) | `src/pages/product-*` |
| `/collections`, `/collections/all`, `/collections/frontpage` | `src/pages/collections*` |
| `/search` (results for any `?q=`) | `src/pages/search` |
| `/cart` | `src/pages/cart` |
| `/checkout` | `src/pages/checkout` (React components) |
| `/pages/contact`, policy pages | `src/pages/page-*` |
| anything else | `src/pages/not-found` |

The URL list is `src/routes.json`. Each URL is its own HTML page (own title, description and
SEO data), so a static host must serve `dist/<url>/index.html` for `<url>` — Netlify, Vercel,
Cloudflare Pages, nginx `try_files $uri $uri/index.html =404;` all do this.

## Structure

```
index.html              shared HTML template (the page head/scripts come from src/pages/<page>/)
vite.config.js          builds one HTML file per URL
public/assets/          images, videos, audio, fonts, css, theme js, order form (easysell), data
src/
  pages/<page>/         head.html, scripts.html, index.js (section list), entry.jsx, sections/
  sections/             sections shared by all pages (site footer, theme footer)
  components/           PageRenderer
  lib/                  page start-up, section builder, section script runner
  storefront/           cart, search, filters, sorting, related products — what the Shopify
                        server used to answer, now answered in the browser
  services/api.js       calls to the backend (contact form, checkout, payment)
```

Each section folder holds `markup.html`, `styles/*.css` and `scripts/*.js`; they are put back
in their original places so the page looks and behaves exactly like the store.

## Website + backend together

The backend in `server/` (see `server/README.md`) serves the built site in production and puts each
page's content from MongoDB into it: sections edited in Admin → Pages, page SEO, logo/favicon,
product prices. Admin panel: `/admin`. Development: run `npm run dev` in `server/` and in the project
root, then open http://localhost:5173 — pages are filled from the backend exactly like production.

Products added in the admin get their own page (`/products/<slug>`) and work in the cart, checkout,
search suggestions and the sitemap. The original store layouts (collection grids, search results grid)
show the original 6 products; their designed product pages are edited in Admin → Pages.

## Backend endpoints used by the site

The API is on the same domain (`/api/…`); set `VITE_API_URL` only if it runs elsewhere.

| Endpoint | Used by | Body |
| --- | --- | --- |
| `POST /api/contact` | contact form (nodemailer) | `{ name, email, phone, message }` |
| `POST /api/checkout/discount` | checkout "Apply" | `{ code, items }` → `{ ok, code, amount }` |
| `POST /api/checkout/order` | checkout "Pay now" | `{ email, billingAddress, items, discountCode }` → `{ orderId, razorpayOrderId, razorpayKeyId, amount, currency }` |
| `POST /api/checkout/verify` | after Razorpay payment | Razorpay response + `orderId` → `{ ok, redirectUrl }` |

`items` = `[{ variantId, productId, title, quantity, price }]`, prices in paise (the server always uses its own prices).

The Aapkageet song page keeps its EasySell order form, which sends orders to EasySell.

## Domain & name

The site is set up for **https://aapkageet.in** (canonical links, og:url, share images and
structured data in every page head) and uses the name "aapkageet.in"; Aapkageet and PSP Ventures
are unchanged. Logo images are the old ones until new files are added in `public/assets/images/`.

## Cart & search notes

- Cart page: +/−/remove update the lines and total immediately. (On the original store they
  showed "There was an error while updating your cart" because its custom header has no cart
  icon; `src/storefront/index.js` adds an invisible stand-in for it.)
- Search: `src/storefront/data/search-known.json` holds answers recorded from the store's own
  search (30 searches, 24 typing suggestions) — same products, order and suggestions. Other queries are matched in `src/storefront/search.js` (plurals, spelling
  variants, small typos, title matches first); words that match nothing show the song product,
  as the store does.
