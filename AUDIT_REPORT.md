# MyStore code audit and feature update report

## Customer order experience

- Delivered order lines now show a 1–5 star rating control, review title and comment form.
- Review submission is restricted on the backend to the authenticated owner of an order whose status is `DELIVERED`, and the selected product must match that exact order line.
- Reviews remain `PENDING` until approved by an administrator; pending reviews do not affect public product ratings.
- Product images and names in order details link to the product detail page. Order-line snapshot information (name, image, variant, quantity and purchased price) remains visible in the order itself.
- The customer account navigation is sticky on desktop, so it remains in place while the main content scrolls. On small screens it stays in normal document flow.

## Return and refund experience

- Customers no longer enter a refund amount.
- Delivered customers select the purchased order line(s), quantities and reason in the return request.
- When the store marks a return as received, the backend calculates the eligible refund from the order-line prices and proportional discount. No tax is added to this calculation for new no-tax orders.
- Paid cancelled orders can only create a full-order refund request; partial/customer-entered amounts are rejected by the backend. The normal cancellation workflow prevents cancelling an already-paid order and handles late-captured online payments through the Razorpay webhook.

## PWA and order notifications

- Added a web app manifest, 192px/512px app icons, Apple web-app metadata and a service worker.
- Supported browsers can install MyStore and launch it in standalone mode without the usual browser address bar. HTTPS is required outside localhost.
- Added customer notification storage, unread/read state, notification centre, push subscription endpoints and Web Push delivery using VAPID keys.
- Order placement (COD), successful online payment, and actual order-status changes create in-app notifications. Saved push subscriptions also receive Web Push notifications.
- Duplicate status/payment events are de-duplicated. Cancel notifications distinguish customer cancellation from store cancellation.
- Push delivery requires the backend `web-push` dependency, VAPID keys, a secure origin and the customer's explicit browser permission. Push is best-effort; in-app notifications are stored independently. Run `npm install` in `backend` to install the new dependency and synchronize the package lockfile before using `npm ci`.

## No-tax requirement

- Removed the GST/tax rate and enable/disable controls from Admin Settings.
- Checkout no longer displays a tax row or calculates tax.
- Backend order creation always writes `taxPrice: 0`, regardless of legacy MongoDB settings.
- Legacy tax settings are ignored; existing historical order records are not rewritten.

## Validation performed

- Backend JavaScript syntax checks: passed.
- Frontend JavaScript/JSX syntax transpilation: passed.
- Frontend local/alias import path check: passed (CSS imports are valid assets).
- Manifest and package JSON parsing: passed.
- Full Next.js production build, npm dependency installation, live MongoDB tests, Web Push delivery, Razorpay, Google OAuth and SMTP integration tests were not run in this environment.

## Setup required before testing push notifications

1. Run `npm install` in `backend` (this project now includes `web-push`).
2. Generate VAPID keys with `npx web-push generate-vapid-keys`.
3. Set backend `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT`.
4. Set the same public key as frontend `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and rebuild/restart the frontend.
5. Serve production over HTTPS and enable notifications from Account → Notifications on each customer device.

This package is an implementation update for local/staging testing, not a declaration of production readiness. Complete the live workflow and security checks before accepting real customer orders.


## Seller, catalog variants and storefront update

- Added the `/seller` workspace and mounted seller-protected backend routes for dashboard metrics, seller-owned products, image upload and seller orders.
- Seller users are routed to the seller workspace after password or Google sign-in. Customer profile routes redirect sellers to `/seller`.
- Product editors support up to 10 product images, option-level colour/colour code, size, material, unit/value, SKU, price, discount and stock, plus flexible category attributes/specifications.
- Cart and checkout use the selected option's current price and stock. Public listings show the lowest option price and derive availability from option stock; server-side price filters and price sorting also use variant pricing.
- Product detail pages include a selectable multi-image gallery.
- Orders include placed/confirmed/processing/packed/shipped/out-for-delivery/delivered/cancelled milestones. New updates store timestamps and notes; older events only show a recorded timestamp when one exists.
- Added the `seed:demo-catalogue` script and setup notes. It preserves user accounts, creates enough active demo product listings to reach 20 per existing category, and adds missing brand/banner/campaign/coupon/store-setting sample records. It does not generate fake customers, orders, payments, refunds or reviews.
- Existing zero-stock inventory is preserved. New demo listings receive demo stock, and legacy products without variants have their existing aggregate stock distributed across the introduced options.
- Seller order status changes are enabled for orders wholly containing that seller's products. For a mixed-seller order, the seller sees their own lines while the store administrator manages the shared order-level status.

## Additional validation for this update

- Backend Node.js syntax checks: 74 files passed.
- Frontend JavaScript/JSX parser checks: 86 files passed.
- Frontend local module paths and named imports from `services/api.js`: passed.
- JSON configuration parsing: 7 files passed.
- A full framework production build and live integrations still require installing dependencies and testing with the project's configured MongoDB, Cloudinary and payment credentials.
