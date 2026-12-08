# Loyal Tech — online store

Website for **Loyal Tech** (Kigali, Rwanda): every product shown with photos and prices in RWF, a cart that sends orders to WhatsApp and email, a wishlist, product reviews, and a dashboard where the owner manages everything from his phone.

**Stack:** React + TypeScript + Vite + Tailwind CSS · Supabase (database, login, image storage, edge function) · Brevo (transactional email)

## Pages

| Customer side | Admin dashboard (`/admin`) |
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
- After deploying, in Supabase → **Authentication → URL Configuration**, set **Site URL** to the live domain and add `https://YOUR-DOMAIN/admin` to the redirect URLs, so the admin login link works.

## Turn on email (Brevo)

1. In Brevo, verify a sender email (Senders & IPs) and create an API key (SMTP & API → API keys).
2. In Supabase → **Edge Functions → Secrets**, add:
   - `BREVO_API_KEY` = your Brevo API key
   - `BREVO_SENDER_EMAIL` = the verified sender address

Until these are set, orders and messages are still saved and visible in the dashboard; emails are simply skipped.

## Admin access

Admins are listed in the `admins` table (currently `kwizerayvesmelody@gmail.com` and `ignaziankiboussoubo@gmail.com`). Go to `/admin`, enter the email, and click the login link sent to that inbox.

## Database

See `supabase/migrations/` for the full schema and row-level security policies. Customers can only read visible products, approved reviews and the shop settings; orders and messages are written only by the edge function and readable only by admins.
