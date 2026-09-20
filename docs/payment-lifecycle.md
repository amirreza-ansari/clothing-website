# Payment lifecycle and staging verification

## Behavior

`Product.stock` is physical inventory; `Product.reservedStock` is the portion held by unpaid orders. Catalogs, favorites, product pages and filters expose `max(0, stock - reservedStock)`. Admin edits cannot reduce physical stock below reserved stock or delete a product with a hold.

Checkout resolves prices and product IDs from MongoDB, aggregates duplicate product lines, reserves every line and creates the order in one transaction. A shortage or failed write rolls back all lines. Holds last 30 minutes. MongoDB must be a replica set or sharded cluster; there is deliberately no nontransactional fallback.

A verified ZarinPal response must contain code 100 or 101 and a reference ID. Confirmation binds the stored authority to the order and atomically saves payment success, consumes inventory and creates the pending fulfillment state. Duplicate confirmations do not repeat stock changes. Negative callbacks never downgrade a paid order.

An expired hold is released atomically. A later verified payment reacquires inventory if all lines remain available. If any line is unavailable, payment stays paid and the order enters manual inventory review without partially consuming other lines. The result page explains that preparation needs review. An operator must resolve inventory or a refund; the software does not claim an automatic refund occurred.

## Fulfillment and recovery

Schedule `POST /api/cron/fulfillment` every minute with `Authorization: Bearer <CRON_SECRET>`. Configure the scheduler to allow enough time for the bounded batch and avoid overlapping runs where possible. Each run:

1. Finds interrupted Tipax requests older than five minutes and marks them for reconciliation.
2. Verifies due unpaid orders, including failed callbacks, using their stored authorities. Retry state is persisted before remote requests.
3. Releases expired reservations and dispatches pending paid Tipax shipments.
4. Looks up uncertain shipments by `secondaryTraceCode` without creating another booking. Found shipments are persisted with an audit entry; missing or ambiguous results stay in manual review.

The order is the durable outbox: a crash after payment commit but before shipment dispatch leaves `fulfillmentStatus=pending`. A single conditional claim changes it to `sending`. A crash after Tipax accepts the booking is recovered by reference lookup. Without a documented provider idempotency guarantee, an empty lookup or a timeout never triggers another shipment automatically.

The worker processes at most 25 payments, 100 expired holds, 25 shipments and 10 uncertain shipment lookups per run. Network calls have 20-second deadlines. Monitor worker errors, queue age, and the manual queue. Unpaid orders older than seven days enter payment review after a successful provider query; provider outages remain retryable.

Operator commands (load the environment for the intended deployment):

```bash
npm run orders:reconcile -- --env=production list
npm run orders:reconcile -- --env=production lookup ORDER_ID
npm run orders:reconcile -- --env=production record ORDER_ID TIPAX_ORDER_ID TRACKING_CODE "reason and operator"
npm run orders:reconcile -- --env=production retry ORDER_ID --confirmed-absent "Tipax confirmed no booking; operator and case reference"
```

`record` and `retry` require a paid order with consumed inventory, a manual shipment state, and a settled previous attempt. `retry` is an explicit operator assertion, after checking the provider account, that no shipment exists. Audit entries are retained. Inventory discrepancies and legacy paid orders require separate physical inventory/payment reconciliation; these commands do not alter their stock.

## Tipax configuration and contract

The adapter follows the staging v3 OpenAPI document at `https://omtestapi.tipax.ir/swagger/v3/swagger.json`, inspected September 18, 2026:

- `POST /api/OM/v3/Account/token`: `username`, `password`, `apiKey`; response `accessToken` and `expiresIn`.
- `GET /api/OM/v3/Cities?title=...`: resolves one exact Persian city name. Missing or ambiguous city matches require review.
- `POST /api/OM/v3/Orders/WithPreDefinedOrigin`: an order reference and a `packages` array containing origin ID, structured destination/beneficiary, parcel characteristics and post-paid `paymentType=20`.
- Registration returns `orderId` and `trackingCodes`; both are required for completion.
- `POST /api/OM/v3/Tracking/BySecondaryTraceCode/{secondaryTraceCode}`: looks up previously accepted bookings.

Configure `TIPAX_ORIGIN_ADDRESS_ID` from the account's saved business addresses and `TIPAX_PACKAGE_PROFILE` as JSON with numeric `weight`, `length`, `width`, `height`, `packingId`, `packageContentId`, `serviceId`, `maxItems`, and `valueMultiplier` (1 or 10). Use actual measured packaging and provider-issued identifiers. Confirm measurement and declared-value units with the Tipax account before choosing the multiplier. The declared value is the order's merchandise total, excluding shipping. `maxItems` limits the profile to parcels it was measured for; larger orders enter manual booking. No guessed parcel dimensions, city IDs or sender address are sent.

## Deployment and legacy migration

1. Confirm transaction-capable MongoDB, set gateway settings and an HTTPS `APP_BASE_URL`, and configure the Tipax origin/profile.
2. Stop old application workers before migrating; do not run the old decrement-after-payment code concurrently with the reservation lifecycle.
3. Preview with `npm run orders:migrate -- --env=production`. Back up the target database using the deployment's normal process, then apply with `npm run orders:migrate -- --env=production --apply`.
4. The migration creates indexes without dropping existing indexes, places legacy unpaid orders into payment recovery with no claimed reservation, and marks legacy paid orders for review. It never guesses whether the old implementation already decremented inventory or booked a shipment. Reruns are safe.
5. Deploy the application and enable the authenticated worker schedule. Resolve the manual legacy queue before treating those orders as fulfilled.

Do not roll back to code that ignores `reservedStock` while holds or pending fulfillment exist.

## Staging verification

Use a dedicated database and deployment. Create ignored `.env.staging.local` with the same configuration as the deployment, including `DEPLOYMENT_ENV=staging`, `CHECKOUT_ENABLED=true`, `STAGING_VERIFICATION=true`, `ZARINPAL_SANDBOX=true`, HTTPS `APP_BASE_URL`, `CRON_SECRET`, MongoDB and Tipax test credentials. `TIPAX_BASE_URL` must use `https://omtestapi.tipax.ir`. Do not point the staging verifier at customer orders or a production database.

`npm run staging:check` checks required configuration, live MongoDB ping/topology, parcel configuration and live Tipax authentication without creating a shipment. It never prints credentials or the authentication token. A passed preflight is not proof of a completed payment/shipment.

Prepare a local JSON checkout payload with real staging product IDs and a recipient authorized for test delivery. Do not commit recipient data:

```json
{
  "items": [{ "productId": "STAGING_PRODUCT_ID", "quantity": 1 }],
  "address": {
    "postalCode": "STAGING_POSTAL_CODE",
    "address": "STAGING_RECIPIENT_ADDRESS",
    "city": "STAGING_CITY",
    "receiverName": "STAGING_RECIPIENT_NAME",
    "receiverPhone": "STAGING_MOBILE"
  },
  "shippingMethod": "tipax",
  "deliveryDate": "SELECTED_DELIVERY_DATE",
  "selectedSlot": "SELECTED_DELIVERY_SLOT",
  "serviceType": "normal"
}
```

```bash
npm run staging:checkout -- start /tmp/checkout.json /tmp/staging-evidence.json
# Complete the returned sandbox payment in the browser.
npm run staging:checkout -- finish /tmp/staging-evidence.json
```

The verifier checks persisted reservation, amount/authority, paid reference, consumed inventory, Tipax order/tracking, repeat verification, and the Persian result page. Keep the test products isolated from other checkouts and inventory edits during the run. It preserves test orders/evidence for investigation; it does not refund, cancel shipments or delete database records. Sandbox checkout may require human interaction; no success is fabricated. Evidence contains order/provider references but no credentials or recipient address; keep it private.

## Verification recorded September 18, 2026

- Live configured MongoDB: ping passed; topology supports transactions. No migration or order mutations were run against this database.
- ZarinPal merchant ID and `APP_BASE_URL`: missing. Live payment/redirect/callback success remains blocked.
- Tipax: configured credentials returned HTTP 400 at the staging token endpoint. Parcel profile is missing. Live booking success remains blocked.
- Local integration suite uses a new temporary `mongod` replica set, with provider responses intercepted in-process. It exercises real MongoDB transactions and crash/concurrency behavior, but does not prove provider acceptance.
- Browser tests mock catalog/category reads; they cover UI behavior, new content routes, validation failures and worker authorization. They are not live gateway tests.
