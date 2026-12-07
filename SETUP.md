# MyStore setup and implementation notes

## 1. Requirements

- Node.js 20.9+ (Node 22 LTS recommended)
- MongoDB local instance or MongoDB Atlas
- npm

## 2. Backend setup

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env`. Configure at least:

- `MONGODB_URL`
- `FRONTEND_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `JWT_RESET_SECRET`

Use three different, long, random JWT secrets. The backend refuses to start if the database URL or JWT secrets are missing.

### Run the cart index migration once

The cart schema now supports multiple variants of the same product and keeps one active cart per customer. If your MongoDB database was used with the older cart schema, run this migration once **before starting the updated backend**:

```bash
npm run migrate:cart-index
```

Back up your database before running schema/index migrations.

### Run the new workflow index migration once

The new Google identity and newsletter unsubscribe fields use sparse unique indexes. Create the new model indexes before using the new workflows:

```bash
npm run migrate:workflows
```

Back up MongoDB first. This command creates model indexes; it does not delete existing application records.

### Start the backend

```bash
npm run dev
```

Promote an already registered account to superadmin:

```bash
npm run promote-admin -- your-email@example.com
```

Log out and log back in after promotion. Public registration always creates a customer; it cannot assign administrator roles.

## 3. Frontend setup

In another terminal:

```bash
cd frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env.local` and set `NEXT_PUBLIC_API_URL`, for example:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_ADMIN_PREVIEW=false
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
```

Start Next.js:

```bash
npm run dev
```

## 4. Storefront workflows connected to the backend

- Home page: live products, newest products, categories ordered by active product count, and active homepage/promotional banners.
- Header and mobile navigation: category links are generated from live categories; New Arrivals, Sale and search links pass query parameters to Shop.
- Shop: server-side category, search, price, rating and sale filters; sorting and pagination.
- Product details: loads MongoDB products only; old static numeric demo products are no longer used.
- Cart: live cart count, quantity updates, removal, stock checks and separate cart lines for product variants.
- Checkout: live cart, saved addresses, address validation, coupon validation, server-calculated totals, COD and Razorpay checkout/signature verification.
- Orders: live customer order history, order details, cancellation of eligible unpaid orders, and campaign attribution.
- Returns: customers can submit return requests for delivered orders within the configured return window; admins approve/reject and confirm receipt. Received items are returned to stock and a linked refund request is created.
- Refunds: customers can request refunds for eligible paid orders. Admins approve/reject; Razorpay refunds are issued through the gateway, while COD/manual refunds require a payout reference. Razorpay webhooks reconcile delayed payment/refund states.
- Newsletter: customer subscriptions are stored in MongoDB, admins can view/delete subscribers and send email campaigns through SMTP, and every newsletter email includes a token-based unsubscribe link.
- Activity Logs: write operations are recorded persistently with actor, method, route, status, IP and timestamp; the log viewer is superadmin-only.
- Roles & Permissions: superadmins can edit role permission matrices; the backend checks permissions on protected admin APIs.
- Settings: store name, support contacts, INR checkout settings, tax, shipping, return window, maintenance mode and newsletter enable/disable are editable in MongoDB. Maintenance mode blocks storefront commerce APIs and displays a maintenance page.
- Campaigns: banner impressions/clicks and campaign-attributed orders update first-party metrics including conversions and attributed order revenue; actual spend can be entered by the admin.
- Wishlist: live saved products and add-to-cart actions.
- Password reset: email-based reset link and reset form. Reset links expire after 10 minutes.
- Contact page: validated form sent through the configured SMTP account.
- Admin catalogue: products, categories, brands, coupons, campaigns and banners use backend APIs. Active homepage banners are now read by the public storefront.
- Admin customers, reviews, inventory, payments, reports and orders load from backend APIs.

## 5. Required optional integrations and business settings

### Razorpay

For online payments, configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` in `backend/.env`. Use Razorpay test credentials during development. Configure the Razorpay webhook URL as `https://YOUR_BACKEND_HOST/api/payments/razorpay/webhook` and subscribe to `payment.captured`, `payment.failed`, `refund.processed` and `refund.failed`. The application verifies browser signatures and webhook HMAC signatures server-side. The webhook is needed to reconcile payments if the browser closes before the checkout callback.

### Google sign-in

Create an OAuth 2.0 Web Client ID in Google Cloud Console. Put it in `GOOGLE_CLIENT_ID` in `backend/.env` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `frontend/.env.local`. Add your local and production frontend origins to the authorized JavaScript origins in Google Cloud Console.

### Email

For password-reset, contact and newsletter emails, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and optionally `CONTACT_EMAIL`. Newsletter bulk sends are delivered in batches of ten and require a working SMTP account.

### Currency, tax and shipping

- Currency is currently restricted to INR because the configured checkout and Razorpay integration are INR-based.
- Default tax is 18% on the discounted subtotal.
- Default shipping is ₹99 below ₹500 and free at/above ₹500.
- These values and the return window can be edited from Admin → Settings. The backend remains authoritative for order totals; existing orders keep their original price snapshots.

Confirm the tax/shipping rules with your accountant before production use.

### Product and banner images

Product, category, brand and banner images currently use image URLs. An upload/storage provider such as S3 or Cloudinary has not been configured.

## 6. External services and remaining boundaries

The following features are implemented inside the application, but require credentials or an external provider before they can operate in a live environment:

- Google sign-in: set the same Google OAuth Web Client ID in backend `GOOGLE_CLIENT_ID` and frontend `NEXT_PUBLIC_GOOGLE_CLIENT_ID`. Add your frontend origin to the Google OAuth authorized JavaScript origins. Without these values, the UI explains how to enable Google sign-in.
- Razorpay online payments and gateway refunds: set the Razorpay API keys and webhook secret, then configure the webhook URL/events above. Gateway refunds cannot be completed without live/test gateway credentials and an eligible captured payment.
- Newsletter email delivery, password reset and contact messages: SMTP credentials must be valid. Subscriptions still save to MongoDB if email sending has not been configured; newsletter sending will return a configuration error until SMTP is available.
- Campaign reporting is first-party storefront reporting: impressions and clicks are tracked from linked homepage banners, conversions and order revenue are attributed to orders created after a banner click, and actual spend is entered by an administrator. This does not connect to Meta Ads, Google Ads or any third-party ad network and does not automatically set prices or spend.
- Product and banner images still use image URLs. No cloud upload provider has been configured.
- Store currency is INR-only; multi-currency pricing/payment conversion is not implemented.

Sensitive infrastructure secrets remain environment-only and are never returned by the settings API. Role permission changes are checked by the backend, not only by hiding navigation links.

## 7. Verification performed for this package

- Frontend JavaScript/JSX syntax parsing and backend JavaScript syntax checks are run for the updated package.
- Import paths and ZIP integrity are checked before delivery.
- A full Next.js production build and live MongoDB/Razorpay/Google/SMTP integration test are not run in this environment. Configure credentials and database access, run both migrations, then run `npm run build` in `frontend` and complete the workflow test checklist before deployment.


## Tax configuration

GST/tax is currently removed from customer checkout and Admin Settings. New orders are always created with `taxPrice: 0`; legacy tax settings in MongoDB are ignored. No customer tax is added. If tax is needed in the future, it must be deliberately reintroduced in both the backend calculation and checkout UI.


## Progressive Web App (PWA) and push notifications

The frontend includes a web app manifest and service worker. On a supported mobile browser, serve the site over HTTPS (localhost is also accepted for development), then use the browser's **Install app** / **Add to Home Screen** action. The installed app opens in standalone mode. iPhone/iPad users generally install through Safari's Share menu.

Push notifications require VAPID keys. In the backend folder run:

```bash
npm install
npx web-push generate-vapid-keys
```

Copy the generated public/private keys into `backend/.env` as `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`, and set `VAPID_SUBJECT` to a valid `mailto:` contact. Copy the same public key into `frontend/.env.local` as `NEXT_PUBLIC_VAPID_PUBLIC_KEY`. Restart both servers and rebuild/redeploy the frontend after changing its public environment variable.

Customers sign in, open Account → Notifications, and select **Enable push notifications** on each device/browser where they want alerts. Browser permission is required. Order placement/payment and subsequent status changes create in-app notifications; Web Push sends those alerts when a saved subscription exists. Push delivery depends on browser/device support and network connectivity.

For production, use HTTPS, a real support email in `VAPID_SUBJECT`, and configure the VAPID keys in your hosting provider's environment settings.
