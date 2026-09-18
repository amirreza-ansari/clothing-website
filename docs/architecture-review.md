# Architecture and reliability review

## Fixed

- **Failures looked like empty inventory.** Homepage, deals, catalog and category navigation now have distinct loading, error, empty and success states. Retry stays local to the failed section.
- **Product pages fabricated inventory.** Database failures now reach the route error boundary; missing records reach the not-found page. Demo specifications, reviews, images and the resetting sale countdown are no longer shown as real store data.
- **Catalog behavior was duplicated.** Database filtering lives in `src/lib/catalog/list-products.ts`; product detail mapping and category traversal have separate server modules. Featured, category and favorite products share one serializer and the same card component. Legacy card paths re-export it for compatibility.
- **Requests could race or hang.** `useResource` and `fetchJson` validate responses, impose a read deadline, cancel superseded requests, and expose explicit retry. Payment mutations are not automatically retried.
- **Errors exposed implementation details.** `AppError` represents expected public errors; `apiError` masks unexpected exceptions and logs server failures. Checkout validates request shape and returns client errors for invalid input. Route and root-layout error boundaries provide Persian recovery screens.
- **Loading was incomplete.** Shared shimmer skeletons, status indicators, route fallbacks and image fallbacks cover product lists, product details, favorites, admin, cart and checkout. Animations honor reduced-motion settings and use the theme palette.
- **Cart and checkout could render before persistence was ready.** Both stores hydrate explicitly. Checkout redirects wait for hydration, while the cart displays loading feedback. Blocked browser storage falls back to memory.
- **Unavailable products were purchasable in the UI.** Catalog/detail controls and cart insertion reject out-of-stock items. Quantities are bounded; checkout still rechecks inventory and authoritative prices.
- **Catalog links and pagination were incomplete.** `/products` and `/deals` now reuse the catalog, and results expose page navigation. Featured query limits are bounded and category traversal handles cycles.
- **Inconsistent shared values.** Shipping/payment summaries now import one packaging fee; number formatting reuses one Persian formatter and rejects non-finite numbers.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build -- --webpack`.

`npm run test:ui` starts a local development server at `http://localhost:3000`; set `PLAYWRIGHT_BASE_URL` to test an already-running server. Use `localhost` for development because Next.js blocks development resources from unconfigured origins. Browser tests mock product/category reads and do not create orders. They exercise delayed responses, retries, stale results, pagination, malformed responses, unavailable products, image failures, reduced motion, mobile overflow and corrupt cart storage. Checkout tests send invalid requests that must fail before database access.

## Payment lifecycle and content follow-up

- Transactional inventory reservations, atomic payment confirmation and a durable fulfillment queue now cover concurrent purchases and interrupted fulfillment. Tipax reference lookup and an audited manual reconciliation command avoid blindly repeating uncertain bookings.
- `/brands` links to working catalog filters; `/blog` includes three Persian guides and detail pages; `/support` includes payment/shipping FAQs and configurable verified contact details.
- Live MongoDB connectivity and transaction-capable topology were confirmed. Live ZarinPal/Tipax success remains blocked by missing gateway/callback configuration and failed Tipax staging authentication/parcel configuration. Read-only preflight and an opt-in live checkout verifier are included.

See [payment lifecycle and staging verification](payment-lifecycle.md) for migration, scheduler configuration, operational recovery, exact blockers and the live verification procedure.
