# Store management

Open `/admin` and sign in with `ADMIN_PASSWORD`. The existing product editor, product-image endpoints and dynamic-pricing screen remain available at their original URLs.

## Available controls

- Notes: `/admin/notes` stores private, shared admin reminders in MongoDB. It starts with editable links and checklists for Liara (hosting, database and storage), Nerkh API, GapGPT, Host Iran (domain) and ZarinPal. Add, edit, complete or delete notes; optional reminder and renewal dates are independent. Dates are entered with the browser date picker (Gregorian) and displayed in Persian using Tehran time. “بررسی شد؛ یادآوری هفته آینده” records the check and schedules the next reminder seven calendar days later without changing the renewal date. Due notes appear first. Reminders are shown on this page only; no subscription polling, email or SMS is performed. Starter notes use insert-only upserts with stable primary keys and deletion tombstones, so repeat visits preserve edits and do not resurrect deleted notes. No new credentials or migration command is required.

- Overview: real database totals, paid sales by Tehran calendar day for the last 30 days, recent orders, sales leaders, low available inventory and pending reviews. No synthetic analytics.
- Notifications: the admin header bell reports successful new purchases and customer support messages. Selecting an item removes it from the unread list and opens the matching order or support conversation; unread customer threads from before the notification feature are included as a fallback.
- Brands: `/admin/brands` creates and edits brands, uploads required logos, assigns one or more existing product categories (including descendants), controls homepage visibility and ordering, supplies catalog filters and category brand shortcuts, and archives brands without breaking existing products. Create product types such as mouse or keyboard under Categories, then assign brands to them. Empty category selection means all product types. The original product brand key stays immutable; the Persian display name is editable.
- Products: Persian/Arabic keyboard and digit tolerant search, availability/discount filters, pagination, mobile cards, existing creation/editing and image management. Products sort newest-created first with a unique ID tie-breaker, so FX refreshes cannot produce repeated or missing rows. Inventory displays available and reserved quantities separately. Deleting the last item on a page returns to the last valid page.
- Categories: create/edit/delete, three-level parent hierarchy, sort position, image upload or URL, fallback icon, homepage visibility. New categories are visible on the homepage by default. The homepage rail and mega menu share `/api/categories/tree`. Deleting categories with products or children is blocked.
- Orders: search by recipient, phone, tracking code or full order ID; filter by fulfillment/payment state; view line items, shipping details and payment references. Paid orders can progress from processing to shipped to delivered with a tracking code. Payment states, reservations and refunds remain owned by the existing payment lifecycle; the dashboard does not manufacture payment confirmations or bypass reconciliation.
- Customers: search, view purchase totals and addresses, edit identity/contact data, block/unblock. Blocked customers cannot log in or use existing authenticated sessions. Order history is retained.
- Coupons: `/admin/coupons` creates and edits percentage or fixed Toman discounts with optional minimum merchandise subtotal, discount cap, start/end dates and activation control. Dates include the selected final day in Tehran time. Customers apply/remove one code on the payment page. Codes apply after product discounts, excluding packaging/shipping, and are revalidated against database prices during order creation. The discount and code are stored on the order; subsequent coupon changes do not alter existing payment amounts. Codes have unlimited redemptions while eligible; disable a code to stop new uses.
- Reviews: signed-in, unblocked customers can submit exactly one review per product. New reviews remain private until approved at `/admin/reviews`. Approve, reject, withdraw approval or remove with confirmation; removal preserves the ownership record so it cannot reset the submission limit. Product ratings are recalculated transactionally from approved reviews. Product pages show submission status, approved-review totals/distribution and pagination.
- Storefront editor: reorder/show/hide homepage sections; edit carousel slides, promotional banners, product-section titles and item counts, trust messages, shared navigation/footer links, support FAQs and custom pages. Page drafts remain private until published. Blog articles have their own publishing workspace. Each tab saves independently and retains edits when switching tabs.
- Blog: `/admin/blog` manages rich articles, categories, private previews, scheduled publishing, moderated guest comments, and blog layout settings. Run the explicit migration before using the new editor; see [blog.md](blog.md).
- Settings: store name, tagline, description/homepage SEO, announcement, support email/phone and address. These feed the header, footer and support page. Navigation changes also feed the existing desktop/mobile mega menu. Connection indicators report configured environment variables, not live service health.

The product editor includes searchable brand cards filtered by category, editable feature rows (up to 100), accessory templates, optional laptop specifications, section shortcuts, completion indicators and a sticky save bar. Features also work through the existing product API as `specs.attributes: [{ label, value }]`; legacy laptop fields are optional when attributes are supplied. Existing laptop specifications remain visible alongside additional features.

The AI panel above the product fields accepts a Persian product description and fills editable suggestions for review. Include exact specifications, price with its unit, stock and warranty; the prompt instructs the model to omit unknown facts. Only active, compatible catalog brands/categories are accepted. Unknown fields retain their current values; generated fields replace their previous values. “بازگردانی فرم قبل از تکمیل هوشمند” restores the previous form values while preserving current photos/colors. The button beside the slug also works when entering the rest of the form manually, using the name and available specifications. Generated English slugs receive a numeric suffix when already used by another product; the unique database index still enforces uniqueness at save time.

Both tools call the authenticated, same-origin `POST /api/admin/products/ai` endpoint using the server-only `GAPGPT_API_KEY` and `GAPGPT_BASE_URL`. `PRODUCT_AI_MODEL` defaults to `gpt-4o-mini`; overrides must support Chat Completions with strict JSON schema. These tools work independently of the storefront chat and blog AI switches. Requests and responses are bounded, provider calls time out after 45 seconds, and malformed/truncated output leaves the form intact. No product is created by AI generation: review the suggestions, choose photos and colors, then use the existing save button. Manual entry remains available when GapGPT is unconfigured or unavailable.

The same panel also accepts a product-page URL through “دریافت مشخصات و تصاویر از لینک”. The authenticated, same-origin `POST /api/admin/products/ai/import` fetches the HTTPS page with public-address DNS pinning, validates redirects, and reads at most 4 MB within 15 seconds. It extracts Product JSON-LD, specification tables, definition lists, microdata, product galleries and share-image metadata, then sends bounded product facts to the existing `PRODUCT_AI_MODEL`. Persian specification rows and names are preserved directly; the model maps fields and translates other labels. No model-generated image URLs are accepted. Up to 100 features and 20 page images are supported, with warnings for limits or missing details. JavaScript-only pages, access challenges and site-specific layouts can prevent a complete import; review the source link and warnings.

URL imports replace product identity/specification fields, keep store pricing/inventory, and automatically copy the extracted images through the existing Liara image import endpoint. The photo quality and optimization rules below still apply. Progress is shown; failed photos can be retried without re-running the AI or duplicating successful photos. Product saving stays disabled during the operation. Undo restores the pre-import fields and gallery; uploaded storage objects are retained, as with other unsaved uploads. This URL workflow does not require the separate image-search model/tool or its checkbox. It uses the existing AI and storage credentials and does not publish a product until the administrator saves the form.

The AI panel includes “جستجوی تصاویر همراه با تکمیل فرم”, checked by default. Uncheck it to fill only the form: no photo-search request is sent. When enabled, successful autofill calls `POST /api/admin/products/ai/images` with the suggested product identity. Turning it off dismisses existing suggestions and aborts the pending browser search request without removing imported photos or changing fields. Turning it back on applies to the next autofill. Slug-only generation does not search. The separate search leaves fields editable and uses the same GapGPT credentials with `PRODUCT_AI_IMAGE_MODEL` (default `gpt-4.1-mini`), the Responses API and `web_search_preview`. The account/model must support that tool. A larger text model alone does not supply image discovery. Search makes one provider request with at most two web tool calls, a 30-second deadline and 2,200 output tokens; it does not use the storefront chat budget. Provider account limits still apply.

Search prefers official/retailer catalog photos on white or transparent backgrounds and also requests up to two reputable review/photo pages as backup sources. Only actual web-search citations are used; catalog sources are prioritized, while PDF documents and social feeds remain excluded, including after redirects. Up to six cited pages are fetched concurrently with eight-second deadlines. Product JSON-LD galleries and Open Graph/Twitter metadata supply candidates, interleaved across sources and deduplicated. Up to 16 candidates are downloaded with three workers, a shared ten-second dispatch budget and a maximum 3.5-second download deadline per photo. Images are decoded with a 20-megapixel limit and a two-second processing timeout. Every suggestion, including a fallback, must pass decoding, resolution and basic content checks. There is no extra provider request for the fallback.

Photo validation requires at least 600 pixels on the long edge and 300 on the short edge, an aspect ratio no greater than 2.5, and a still image. Blank images and tiny subjects surrounded by excessive white space are discarded. A small RGB sample evaluated on white is classified as a white-background catalog photo when each border band is at least 94% near-white and white connected to the outside covers 25–90% of the image. If any photos pass that classification, only those are suggested. Otherwise, usable photos with other backgrounds are suggested with a Persian notice explaining the fallback. Candidates are ranked by clean borders and resolution; at most six are shown. This is a conservative pixel heuristic, not semantic verification: administrators still check product identity, composition, watermarks and reuse rights. When no usable photos are accessible, the panel shows an empty-result notice. Autofilled fields remain available and the search can be retried.

Each suggestion shows a preview and source link. “افزودن به تصاویر محصول” calls the authenticated, same-origin `POST /api/admin/product-images/import`, downloads the chosen photo, rechecks its quality, optimizes it through the existing image pipeline and stores it under `products/` in Liara. Both white-background and fallback photos can be imported. Existing colored or real-world backgrounds are preserved; only transparency is flattened onto white on this import path. Ordinary manual uploads retain their existing transparency behavior. It appends the stored URL without replacing existing photos; repeated clicks cannot add the same selection twice. Import errors are retryable, and saving/autofill/undo are disabled during import. Undo preserves photos already selected. Remote reads allow HTTPS only, pin validated public DNS addresses, revalidate every redirect (maximum three), and bound pages to 1 MB and image downloads to 10 MB with a 12-second deadline. Imports require the existing Liara configuration; searches do not write to the bucket or product database.

Select a product photo in the color section, click/tap a point and choose “افزودن رنگ”. Manual color selection and removing swatches are also available. Existing color strings are retained. Keyboard users can move through photo pixels with arrow keys (Shift moves ten pixels). Storage images without CORS permission use the authenticated sampling endpoint, which only reads `products/` objects from the configured bucket. Other external image hosts need CORS or a re-upload to the store. Transparent pixels are not added as colors.

## Storage and compatibility

Brands have their own `Brand` collection. Opening brand management or the product editor automatically imports the old fixed brand list, existing product brand/category pairs, and storefront logos. This import uses insert-only upserts with a unique normalized key: repeat visits preserve edited labels, pictures, category assignments, ordering, visibility and archived status. Product references and the original storefront content remain intact. Legacy brands without logos are marked for image selection. The old Content → Brands tab links to the new section, and writes to the old brand-content action are rejected. Before the first import, public pages use existing content as a fallback. `npm run brands:migrate -- --env=production --apply` can also run the import explicitly against the configured database.

Content is stored in the `SiteContent` collection as a singleton with `_id: storefront`. Existing content is used as the default until the first save. Existing categories need no migration: missing `image` falls back to an icon; missing `showOnHome` means visible. Existing users without `isBlocked` remain active.

All upload routes optimize images before writing to Liara, using the existing bucket configuration (`LIARA_ENDPOINT`, `LIARA_BUCKET_NAME`, `LIARA_ACCESS_KEY`, `LIARA_SECRET_KEY`, optionally `LIARA_PUBLIC_BASE_URL`). The bucket must serve public images. Content keeps the `content/` prefix and products keep `products/`.

Still images, including transparent PNGs, become WebP with a default budget of **300 × 1024 bytes**. The optimizer starts at quality 82 and a maximum 2048px long edge, tries quality down to 60, and reduces dimensions if necessary. It preserves aspect ratio, orientation and transparency, never enlarges a small image, and does not reduce the long edge below 640px (or the source size if already smaller). If those quality/dimension floors cannot meet the budget, the upload returns a Persian validation error instead of storing an oversized result. The 10 MB input limit remains; decoded images are limited to 40 million pixels.

In `/admin/settings`, administrators can set the maximum long edge (512–4096px), preferred quality (60–95) and target size (100–1024 KB). Old settings automatically use a 300 KB target without a database migration. Both upload controls show original/stored size and savings. Animated GIFs remain unchanged to preserve animation; the interface identifies this exception. External URLs and existing objects are unchanged. Re-upload an old image to optimize it.

Removing a content reference does not delete its stored object because it may be shared. Product replacement uploads the optimized object before attempting removal of the previous one. Images referenced by any saved product are retained so copied products can safely share files. Removing a retained reference from a form does not delete the stored object.

Secrets, courier/payment configuration and infrastructure settings remain server environment variables. Refunds remain outside these screens. Product-section membership follows the existing catalog rules; product discounts and catalog ratings remain editable in the product editor. The product detail page derives its review rating directly from approved reviews.

Coupon and review submissions ensure their unique indexes exist before writing because automatic index creation is disabled. Existing reviews retain their approval state; missing rejection/removal flags mean false. No destructive data migration is required. Coupon codes use 3–40 English letters, digits, hyphens or underscores; case and Persian/Arabic digits are normalized.

Run `npm run db:create-indexes -- --env=production` as part of the normal database deployment process to include the new collection index. Image processing uses the direct `sharp` runtime dependency; the interface uses the installed Lucide and Radix packages.

## Verification

Product and order deletion use MongoDB transactions, as checkout already does, and require a replica set. Deleting an unpaid order releases its held inventory in the same transaction; deleting a paid/consumed order does not restore sold stock. Products with held or manual-review reservations remain protected. Retrying deletion of an already deleted product succeeds.

Older order deletions could leave a product's `reservedStock` counter without an owning order. To inspect one product, run `node --conditions=react-server --import tsx scripts/product-reservation-repair.ts --env=production --product=<id>` with the production environment explicitly supplied (or use `--env-file=/absolute/path`). Add `--apply` to clear only an orphaned counter. The repair rechecks ownership transactionally, preserves stock and product data, and refuses held/manual reservations. Product deletion also checks owning orders transactionally instead of trusting stale counters.

Run `node --conditions=react-server --import tsx --test tests/integration/payment-lifecycle.test.ts` for pagination, orphan-repair, order-deletion, and checkout race regressions. This suite starts its own disposable local MongoDB replica set.

In Orders, expand a purchase and choose **چاپ برگه ارسال**. An admin-only preview opens in a new tab with the saved recipient name, phone, city, full address, postal code, shipping method, order reference, product names, warranties and quantities. Choose **چاپ برگه ارسال** in the preview to print or save a PDF. The layout defaults to A5; disable browser headers and footers in the print dialog. It uses the checkout snapshots even if the customer profile or catalog later changes. This is a packing slip, not a courier booking or an official Tipax waybill. Browser coverage: `tests/ui/order-print.spec.ts`, using the isolated server below.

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
mongod --dbpath /tmp/lamerd-admin-mongo --port 27129 --bind_ip 127.0.0.1 --replSet adminuitest

# In another terminal, initialize the replica set, then seed the empty test database.
mongosh --port 27129 --eval 'rs.initiate({_id:"adminuitest",members:[{_id:0,host:"127.0.0.1:27129"}]})'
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

Notes browser coverage: run `tests/ui/admin-notes.spec.ts` with the isolated server and `ADMIN_E2E_PASSWORD` described above. This suite deliberately edits and deletes starter notes; never point it at the production database.

## Copying products

Choose **کپی محصول** from the product list (desktop or mobile) or an existing product’s edit page. The creation form copies its description, SEO fields, category, brand, specs, images, colors, warranty, badges, discount and pricing configuration. Update the name, RAM/GPU or other features, price and stock, then choose **ایجاد محصول** to publish a separate product. Opening or canceling the form creates no product.

The copy starts with zero stock and rating, no reservations or review history, and an editable available URL ending in `-copy` (with a numeric suffix when needed). Existing and historical product URLs remain reserved; availability is checked again when saving. The original product stays unchanged.

Regression checks: `tests/integration/product-duplication.test.ts` starts its own disposable local MongoDB. Run `tests/ui/product-duplication.spec.ts` against the isolated seeded admin server described above to verify desktop/mobile actions, cancellation, editing and publishing.
