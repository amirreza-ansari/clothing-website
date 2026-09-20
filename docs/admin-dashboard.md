# Store management

Open `/admin` and sign in with `ADMIN_PASSWORD`. The existing product editor, product-image endpoints and dynamic-pricing screen remain available at their original URLs.

## Available controls

- Overview: real database totals, paid sales by Tehran calendar day for the last 30 days, recent orders, sales leaders, low available inventory and pending reviews. No synthetic analytics.
- Brands: `/admin/brands` creates and edits brands, uploads required logos, assigns one or more existing product categories (including descendants), controls homepage visibility and ordering, supplies catalog filters and category brand shortcuts, and archives brands without breaking existing products. Create product types such as mouse or keyboard under Categories, then assign brands to them. Empty category selection means all product types. The original product brand key stays immutable; the Persian display name is editable.
- Products: search, availability/discount filters, pagination, mobile cards, existing creation/editing and image management. Inventory displays available and reserved quantities separately.
- Categories: create/edit/delete, three-level parent hierarchy, sort position, image upload or URL, fallback icon, homepage visibility. New categories are visible on the homepage by default. The homepage rail and mega menu share `/api/categories/tree`. Deleting categories with products or children is blocked.
- Orders: search by recipient, phone, tracking code or full order ID; filter by fulfillment/payment state; view line items, shipping details and payment references. Paid orders can progress from processing to shipped to delivered with a tracking code. Payment states, reservations and refunds remain owned by the existing payment lifecycle; the dashboard does not manufacture payment confirmations or bypass reconciliation.
- Customers: search, view purchase totals and addresses, edit identity/contact data, block/unblock. Blocked customers cannot log in or use existing authenticated sessions. Order history is retained.
- Reviews: approve, withdraw approval or delete with confirmation. Product ratings are recalculated from approved reviews.
- Storefront editor: reorder/show/hide homepage sections; edit carousel slides, promotional banners, product-section titles and item counts, trust messages, shared navigation/footer links, support FAQs and custom pages. Page drafts remain private until published. Blog articles have their own publishing workspace. Each tab saves independently and retains edits when switching tabs.
- Blog: `/admin/blog` manages rich articles, categories, private previews, scheduled publishing, moderated guest comments, and blog layout settings. Run the explicit migration before using the new editor; see [blog.md](blog.md).
- Settings: store name, tagline, description/homepage SEO, announcement, support email/phone and address. These feed the header, footer and support page. Navigation changes also feed the existing desktop/mobile mega menu. Connection indicators report configured environment variables, not live service health.

The product editor includes searchable brand cards filtered by category, editable feature rows (up to 20), accessory templates, optional laptop specifications, section shortcuts, completion indicators and a sticky save bar. Features also work through the existing product API as `specs.attributes: [{ label, value }]`; legacy laptop fields are optional when attributes are supplied. Existing laptop specifications remain visible alongside additional features.

The AI panel above the product fields accepts a Persian product description and fills editable suggestions for review. Include exact specifications, price with its unit, stock and warranty; the prompt instructs the model to omit unknown facts. Only active, compatible catalog brands/categories are accepted. Unknown fields retain their current values; generated fields replace their previous values. “بازگردانی فرم قبل از تکمیل هوشمند” restores the previous form values while preserving current photos/colors. The button beside the slug also works when entering the rest of the form manually, using the name and available specifications. Generated English slugs receive a numeric suffix when already used by another product; the unique database index still enforces uniqueness at save time.

Both tools call the authenticated, same-origin `POST /api/admin/products/ai` endpoint using the server-only `GAPGPT_API_KEY` and `GAPGPT_BASE_URL`. They always use `gpt-4o-mini` and work independently of the storefront chat and blog AI switches. Requests and responses are bounded, provider calls time out after 45 seconds, and malformed/truncated output leaves the form intact. No product is created by AI generation: review the suggestions, add photos and select colors, then use the existing save button. Manual entry remains available when GapGPT is unconfigured or unavailable.

Select a product photo in the color section, click/tap a point and choose “افزودن رنگ”. Manual color selection and removing swatches are also available. Existing color strings are retained. Keyboard users can move through photo pixels with arrow keys (Shift moves ten pixels). Storage images without CORS permission use the authenticated sampling endpoint, which only reads `products/` objects from the configured bucket. Other external image hosts need CORS or a re-upload to the store. Transparent pixels are not added as colors.

## Storage and compatibility

Brands have their own `Brand` collection. Opening brand management or the product editor automatically imports the old fixed brand list, existing product brand/category pairs, and storefront logos. This import uses insert-only upserts with a unique normalized key: repeat visits preserve edited labels, pictures, category assignments, ordering, visibility and archived status. Product references and the original storefront content remain intact. Legacy brands without logos are marked for image selection. The old Content → Brands tab links to the new section, and writes to the old brand-content action are rejected. Before the first import, public pages use existing content as a fallback. `npm run brands:migrate -- --env=production --apply` can also run the import explicitly against the configured database.

Content is stored in the `SiteContent` collection as a singleton with `_id: storefront`. Existing content is used as the default until the first save. Existing categories need no migration: missing `image` falls back to an icon; missing `showOnHome` means visible. Existing users without `isBlocked` remain active.

All upload routes optimize images before writing to Liara, using the existing bucket configuration (`LIARA_ENDPOINT`, `LIARA_BUCKET_NAME`, `LIARA_ACCESS_KEY`, `LIARA_SECRET_KEY`, optionally `LIARA_PUBLIC_BASE_URL`). The bucket must serve public images. Content keeps the `content/` prefix and products keep `products/`.

Still images, including transparent PNGs, become WebP with a default budget of **300 × 1024 bytes**. The optimizer starts at quality 82 and a maximum 2048px long edge, tries quality down to 60, and reduces dimensions if necessary. It preserves aspect ratio, orientation and transparency, never enlarges a small image, and does not reduce the long edge below 640px (or the source size if already smaller). If those quality/dimension floors cannot meet the budget, the upload returns a Persian validation error instead of storing an oversized result. The 10 MB input limit remains; decoded images are limited to 40 million pixels.

In `/admin/settings`, administrators can set the maximum long edge (512–4096px), preferred quality (60–95) and target size (100–1024 KB). Old settings automatically use a 300 KB target without a database migration. Both upload controls show original/stored size and savings. Animated GIFs remain unchanged to preserve animation; the interface identifies this exception. External URLs and existing objects are unchanged. Re-upload an old image to optimize it.

Removing a content reference does not delete its stored object because it may be shared. Product replacement uploads the optimized object before attempting removal of the previous one.

Secrets, courier/payment configuration and infrastructure settings remain server environment variables. Coupon/refund systems are not introduced by these screens. Product-section membership follows the existing catalog rules; discounts and product ratings remain editable in the product editor.

Run `npm run db:create-indexes -- --env=production` as part of the normal database deployment process to include the new collection index. Image processing uses the direct `sharp` runtime dependency; the interface uses the installed Lucide and Radix packages.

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
