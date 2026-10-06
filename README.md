# لپ ایران

Persian-first e-commerce foundation for laptops, hardware, and accessories.

## Stack

- Next.js 16 App Router, React 19, and TypeScript
- Tailwind CSS 4 with RTL-aware semantic tokens
- Radix UI primitives and Lucide icons
- Mongoose for MongoDB on Liara
- Vazirmatn bundled locally with its OFL license

## Getting Started

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Set `MONGODB_URI` in `.env.local` with the database name included in the URI.
Never prefix it with `NEXT_PUBLIC_`; the connection helper is server-only.

## Scripts

```bash
npm run dev
npm run lint
npm run typecheck
npm test
npm run db:check -- --env=development
npm run db:seed:landing
npm run build
npm run test:ui
```

`db:check -- --env=development` explicitly loads development settings, opens the shared connection, issues a read-only `ping`, and closes it. `db:seed:landing` deletes existing categories/products and inserts the Persian demo dataset for the landing page. `test:ui` starts a development server on `http://localhost:3000` and uses the system Chromium at `/usr/bin/chromium` because the Playwright browser CDN is not reachable from this network.
Production builds use Turbopack. `npm run build:webpack` remains available for
environments that restrict Turbopack worker ports. Development retains Webpack.

## Dynamic pricing

Products can use a fixed Toman price or a dynamic price derived from the live
USD/AED rates at `nerkh-api.ir`.

```bash
# Required for dynamic pricing
NERKH_API_CODE=your-nerkh-api-code

# Optional
NERKH_API_BASE_URL=https://nerkh-api.ir
DYNAMIC_PRICING_REFRESH_MS=300000
```

The rate parser reads the `prices.USD` and `prices.AED` entries from the
`/api/YOUR_API_CODE/currency/` JSON response, converts the provider's rial
quotes to tomans once, caches them in memory for five minutes by default, and
refreshes dynamic products on catalog/PDP reads when the cache is stale. Set
`NERKH_API_RATE_UNIT=toman` only for a compatible endpoint that already returns
toman quotes.

The admin dashboard is available at `/admin/login`. Set `ADMIN_PASSWORD`,
`CRON_SECRET`, and the Kavenegar API/template variables in `.env.local` before
deploying; the cron refresh endpoint is
`GET`/`POST /api/cron/pricing` with `Authorization: Bearer <CRON_SECRET>`.

## Torob product feed

`POST /api/torob/v3/products` exports the catalog using Torob API v3 and verifies
Torob's signed JWTs. Product pages expose the same permanent ID in a `product_id`
meta tag. See [Torob setup, testing, and support-ticket instructions](docs/torob.md).

## RTL and Design Conventions

- Root document is `lang="fa-IR"` with `dir="rtl"`.
- Prices are already in Tomans; `formatToman()` only localizes digits and adds `تومان`.
- Use semantic Tailwind tokens from `src/app/globals.css`, including `.dark` overrides.
- Isolate Latin model names and email inputs with `<bdi dir="ltr">` or `dir="ltr"`.
- Prefer Server Components; add `"use client"` only for interactive primitives.

## Payment lifecycle and staging verification

Checkout reserves inventory inside a MongoDB transaction (`reservedStock`) for ۳۰ minutes. Payment confirmation atomically consumes the reservation and decrements stock. Tipax shipments are arranged manually with پس‌کرایه: customers pay the courier on delivery, while checkout charges only the existing packaging fee. Staff enter tracking codes and update shipping status in the admin orders page. A scheduled `POST /api/cron/fulfillment` runs payment recovery, releases expired holds, and drains the Kavenegar SMS outbox; it does not contact a courier.

Run the deterministic checks with `npm test`, `npm run typecheck`, `npm run lint`, and `npm run test:integration`. The integration suite requires `mongod` on PATH, starts a temporary local MongoDB replica set and never uses the configured database. Provider responses in this suite are simulated.

Live success-path verification requires credentials and a dedicated staging deployment. Put them in ignored `.env.staging.local`, set `STAGING_VERIFICATION=true`, `ZARINPAL_SANDBOX=true`, `APP_BASE_URL` to an HTTPS staging origin. First run `npm run staging:check`; then use `npm run staging:checkout -- start checkout.json` and finish the sandbox payment with `npm run staging:checkout -- finish /path/to/evidence.json`. The verifier writes evidence without credentials or recipient data. See [the lifecycle runbook](docs/payment-lifecycle.md) for manual postpaid shipping, migration, scheduling and staging verification.

Run `npm run orders:migrate -- --env=production` to preview legacy orders. Applying it (`--apply`) leaves paid legacy orders in manual review because the previous lifecycle cannot prove whether inventory was decremented.

## Production deployment

```bash
npm run release:check
npm run deploy
```

The deploy command submits a managed Liara build with caching enabled. Watch the
release in the Liara console: detached submission is not confirmation of a
successful rollout. Database and provider settings belong in Liara's environment
panel before deployment; local `.env*` files are excluded from uploads.

Follow [the Liara release runbook](docs/production-deployment.md). The full storefront, checkout pages and configured AI features can run before a
merchant ID is available. Missing `ZARINPAL_MERCHANT_ID` blocks only payment
initiation, before orders or inventory holds are created. Use
Node.js 24 and the committed npm lockfile. Production maintenance commands require
`--env=production` and either exported settings or an explicit `--env-file`; they
never implicitly load development secrets. Use `db:create-indexes` for additive
index changes and `production:check` for read-only release preflight.
