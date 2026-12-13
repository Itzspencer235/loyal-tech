# Loyal Tech — online store

Website for **Loyal Tech** (Kigali, Rwanda): every product shown with photos and prices in RWF, a cart that sends orders to WhatsApp and email, a wishlist, product reviews, and a dashboard where the owner manages everything from his phone.

**Stack:** React + TypeScript + Vite + Tailwind CSS · Supabase (database, login, image storage, edge function) · Brevo (transactional email)

## Pages

| Customer side | Admin dashboard (`/loyaltech250/admin`, not linked on the public site) |
|---|---|
| Home, Shop (search, category, brand, condition, sort) | Dashboard: new orders, monthly sales, low stock |
| Product page (gallery, specs, reviews, WhatsApp order) | Products: add/edit, photo upload, price, stock, featured, hide |
| Cart, Checkout, Order confirmation | Orders: status, one-tap WhatsApp to customer |
| Wishlist | Reviews: approve / hide / delete |
| Repairs & Services, Exchange programme | Messages from the contact page |
| About, FAQ, Contact (form, map, hours) | Settings: phone, WhatsApp, email, address, hours, banner |

## How ordering works

1. Customer adds products to the cart and checks out (no online payment).
2. The `storefront` edge function re-checks prices and stock from the database, saves the order (`LT-1001`, `LT-1002` …) and emails the owner (and the customer, if they gave an email) through Brevo.
3. The confirmation page offers a **Send order on WhatsApp** button with the full order prefilled.

## Setting up a new Supabase project

1. Supabase → **SQL Editor** → paste all of `supabase/setup.sql` → **Run** (once).
2. **Edge Functions** → **Deploy a new function** → **Via Editor** → name it `storefront`, paste `supabase/functions/storefront/index.ts`, and turn **off** "Verify JWT" (the function checks admins itself) → Deploy.
3. **Edge Functions → Secrets**: `GEMINI_API_KEY`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
4. **Authentication → URL Configuration**: Site URL = the Netlify address; Redirect URLs = `https://YOUR-SITE/**` and `https://YOUR-SITE/account`.
5. Netlify environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_CLOUDINARY_CLOUD_NAME` → Trigger deploy.

## Product photos (Cloudinary)

Admin uploads go straight from the browser to Cloudinary (folder `loyal-tech/products`), signed by the `cloudinary_sign` action so only admins can upload. The site requests each photo resized and compressed for its slot (`f_auto,q_auto,w_…`), so pages stay fast on mobile data. Customer request photos stay private in Supabase Storage.

## Run locally

```bash
cd web
cp .env.example .env
npm install
npm run dev
```

## Deploy (Vercel or Netlify)

- Root directory: `web` · Build command: `npm run build` · Output: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (values in `web/.env.example`)
- SPA routing is already configured (`vercel.json`, `public/_redirects`).
- After deploying, in Supabase → **Authentication → URL Configuration**, set **Site URL** to the live domain and add `https://YOUR-DOMAIN/**` to the redirect URLs, so the admin login link works.

## Turn on email (Brevo)

1. In Brevo, verify a sender email (Senders & IPs) and create an API key (SMTP & API → API keys).
2. In Supabase → **Edge Functions → Secrets**, add:
   - `BREVO_API_KEY` = your Brevo API key
   - `BREVO_SENDER_EMAIL` = the verified sender address

Until these are set, orders and messages are still saved and visible in the dashboard; emails are simply skipped.

## Admin access

Admins are listed in the `admins` table (currently `kwizerayvesmelody@gmail.com`, `ignaziankiboussoubo@gmail.com` and `loyaltech250@gmail.com`). Go to `/loyaltech250/admin` (change it in `web/src/lib/adminPath.ts`), enter the email, and click the login link sent to that inbox.

## Database

See `supabase/migrations/` for the full schema and row-level security policies. Customers can only read visible products, approved reviews and the shop settings; orders and messages are written only by the edge function and readable only by admins.

## Product requests ("Can't find it?")

Customers open `/request`, upload up to 4 photos (stored privately in the `request-photos` bucket), describe the item, set a budget and condition. Yves sees them under **Admin → Requests**, can enter a price, change the status and reply on WhatsApp in one tap. Signed-in customers see their requests under **My account**.

## AI (Gemini)

Two features use Google Gemini through the `storefront` edge function, so the key never reaches the browser:

- **Ask AI** (floating button): a shopping assistant that only recommends products from the live catalogue, in English, French or Kinyarwanda.
- **Identify with AI** on the request page: reads the customer's photo and fills in the product name and details.
- **AI writer** in Admin → Products (admins only): from the product photos and a few rough notes ("hp 840 g5 i5 8th gen 8gb 256ssd small scratch"), writes a clean product name, description and specification list. It only states specs it can see in the photos or that were written in the notes, and lists anything to double-check before publishing.

To switch them on, create a key at https://aistudio.google.com/apikey and add it in Supabase → **Edge Functions → Secrets**:

- `GEMINI_API_KEY` = your key
- `GEMINI_MODEL` (optional) = defaults to `gemini-3.5-flash-lite`

Without the key the buttons show a friendly "not switched on yet" message.

## Customer login

`/account` offers **Google**, **Facebook** and **email code** sign-in (no password). After signing in, customers add their name and phone number; these pre-fill checkout and request forms, and orders/requests are linked to the account.

- **Email code** works straight away. For a 6-digit code instead of only a link, edit Supabase → Authentication → Email Templates → Magic Link and include `{{ .Token }}`.
- **Google**: create an OAuth client in Google Cloud Console (Web application), add the redirect URL shown in Supabase → Authentication → Providers → Google, then paste the client ID and secret there.
- **Facebook**: create an app at developers.facebook.com with Facebook Login, add the Supabase redirect URL, then paste the App ID and secret in Supabase → Providers → Facebook.
- Add your live domain `https://YOUR-DOMAIN/account` to Authentication → URL Configuration → Redirect URLs.

Phone-number login by SMS is possible later with an SMS provider (Twilio, etc.), which costs per message; for now the phone number is collected on the profile.

## Languages

The customer site is available in **Kinyarwanda, English and French** (switcher in the header; the choice is remembered per device, and the browser language is used on a first visit). Translations live in `web/src/lib/i18n-rw.ts` and `web/src/lib/i18n-fr.ts`, keyed by the English text, so fixing a word means editing one line. Product names and descriptions are shown as Yves writes them. The admin dashboard stays in English.

## Shop features (v3)

- **Spec filters** (RAM, storage, processor, screen, price) and **compare 2–3 products** — both can be switched off in *Dashboard → Settings → Website features*.
- **Flash sales:** in the product editor put the sale price in *Price*, the normal price in *Old price*, and set *Flash sale ends*. A countdown shows on the site and the normal price returns automatically.
- **Promo codes** (*Dashboard → Promo codes*): percent or fixed, minimum order, max uses, last day. Checked on the server only.
- **Order tracking** (`/track`): customer enters order number + phone. Changing an order's status in the dashboard emails the customer (if they gave an email) and logs a history.
- **PDF invoice** with the logo — for customers (tracking / success page) and for staff (order card).
- **Warranty** on every product (default in Settings, override per product).
- **Share product** (Products → share icon): photos + details to WhatsApp/Instagram from a phone; on a computer it opens WhatsApp with text and link.
- **Reports** (*Dashboard → Reports*): date range, totals, best sellers, Excel download (Orders, Items, By product, Stock). Low-stock limit is in Settings.
- **Dashboard as an app:** open the dashboard address on a phone → *Add to Home Screen*. Tap *Enable order alerts* for sound + notifications while the app is open. (Alerts while the app is fully closed would need a push server and are not included; order emails/WhatsApp still arrive.)
- **Link previews & Google:** `web/netlify/edge-functions` adds photo/name/price previews and product data for Google, plus `/sitemap.xml` and `/robots.txt`. Submit `https://YOUR-SITE/sitemap.xml` in Google Search Console.

Run `supabase/migrations/003_features.sql` (already part of `supabase/setup.sql`) and redeploy the `storefront` function. Optional function secret: `SITE_URL` (used in tracking links in emails).
