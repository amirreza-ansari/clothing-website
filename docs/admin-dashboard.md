# Store management

Open `/admin` and sign in with `ADMIN_PASSWORD`. The existing product editor, product-image endpoints and dynamic-pricing screen remain available at their original URLs.

## Available controls

- Overview: real database totals, paid sales by Tehran calendar day for the last 30 days, recent orders, sales leaders, low available inventory and pending reviews. No synthetic analytics.
- Products: search, availability/discount filters, pagination, mobile cards, existing creation/editing and image management. Inventory displays available and reserved quantities separately.
- Categories: create/edit/delete, three-level parent hierarchy, sort position, image upload or URL, fallback icon, homepage visibility. New categories are visible on the homepage by default. The homepage rail and mega menu share `/api/categories/tree`. Deleting categories with products or children is blocked.
- Orders: search by recipient, phone, tracking code or full order ID; filter by fulfillment/payment state; view line items, shipping details and payment references. Paid orders can progress from processing to shipped to delivered with a tracking code. Payment states, reservations and refunds remain owned by the existing payment lifecycle; the dashboard does not manufacture payment confirmations or bypass reconciliation.
- Customers: search, view purchase totals and addresses, edit identity/contact data, block/unblock. Blocked customers cannot log in or use existing authenticated sessions. Order history is retained.
- Reviews: approve, withdraw approval or delete with confirmation. Product ratings are recalculated from approved reviews.
- Storefront editor: reorder/show/hide homepage sections; edit carousel slides, promotional banners, product-section titles and item counts, brands, trust messages, shared navigation/footer links, articles, support FAQs and custom pages. Article/page drafts remain private until published. Each tab saves independently and retains edits when switching tabs.
- Settings: store name, tagline, description/homepage SEO, announcement, support email/phone and address. These feed the header, footer and support page. Navigation changes also feed the existing desktop/mobile mega menu. Connection indicators report configured environment variables, not live service health.

## Storage and compatibility

Content is stored in the `SiteContent` collection as a singleton with `_id: storefront`. Existing content is used as the default until the first save. Existing categories need no migration: missing `image` falls back to an icon; missing `showOnHome` means visible. Existing users without `isBlocked` remain active.

Category and content images reuse the existing Liara client and bucket configuration (`LIARA_ENDPOINT`, `LIARA_BUCKET_NAME`, `LIARA_ACCESS_KEY`, `LIARA_SECRET_KEY`, optionally `LIARA_PUBLIC_BASE_URL`). Uploads use the `content/` prefix, validate raster format/signature and enforce the existing 10 MB maximum. The bucket must serve public images. Removing/replacing a content reference does not delete the stored object, since it may be shared elsewhere. Product image storage keeps its original `products/` behavior.

Secrets, courier/payment configuration and infrastructure settings remain server environment variables. Coupon/refund systems are not introduced by these screens. Product-section membership follows the existing catalog rules; discounts and product ratings remain editable in the product editor.

Run `npm run db:sync-indexes` as part of the normal database deployment process to include the new collection index. No runtime dependency was added; the interface uses the installed Lucide and Radix packages.

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The admin browser suite writes to its target server. Use a separate, disposable local MongoDB and an empty database whose name ends in `_test`. The seed command refuses remote or nonempty databases.

```bash
# Start a local MongoDB on port 27129 with its own temporary data directory.
mkdir -p /tmp/lamerd-admin-mongo
mongod --dbpath /tmp/lamerd-admin-mongo --port 27129 --bind_ip 127.0.0.1

# In another terminal, seed the empty test database.
MONGODB_URI=mongodb://127.0.0.1:27129/lamerd_admin_dashboard_test \
  node --conditions=react-server --import tsx scripts/admin-ui-seed.ts

# After building, start the isolated application.
MONGODB_URI=mongodb://127.0.0.1:27129/lamerd_admin_dashboard_test \
AUTH_SECRET=local-admin-ui-session-secret \
ADMIN_PASSWORD=local-admin-ui-test npm run start -- --hostname localhost --port 3105

# Run the browser checks against that server only.
PLAYWRIGHT_BASE_URL=http://localhost:3105 \
ADMIN_E2E_PASSWORD=local-admin-ui-test \
  npx playwright test tests/ui/admin.spec.ts --workers=1
```

Use fresh fixtures for each full run: order-transition tests intentionally advance a paid order. The upload browser test mocks the storage response, while persisting the resulting category URL to MongoDB and verifying it on the homepage. It does not write files to a live Liara bucket. Screenshots are written to `/tmp/lamerd-admin-mobile.png` and `/tmp/lamerd-admin-desktop.png`.
