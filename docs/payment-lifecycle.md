# Payment lifecycle and staging verification

## Behavior

`Product.stock` is physical inventory; `Product.reservedStock` is the portion held by unpaid orders. Catalogs, favorites, product pages and filters expose `max(0, stock - reservedStock)`. Admin edits cannot reduce physical stock below reserved stock or delete a product with a hold.

Checkout resolves prices and product IDs from MongoDB, aggregates duplicate product lines, reserves every line and creates the order in one transaction. A shortage or failed write rolls back all lines. Holds last 30 minutes. MongoDB must be a replica set or sharded cluster; there is deliberately no nontransactional fallback.

A verified ZarinPal response must contain code 100 or 101 and a reference ID. Confirmation binds the stored authority to the order and atomically saves payment success, consumes inventory and creates the pending fulfillment state. Duplicate confirmations do not repeat stock changes. Negative callbacks never downgrade a paid order.

If gateway initiation fails before an authority is saved or a payment link is returned, the order is marked failed and its reservation is released immediately in a transaction. Cleanup is idempotent and cannot release an issued or paid payment. If cleanup itself fails, the expiration worker still releases the hold. Gateway business errors retain their provider codes, including HTTP 400/422 responses; network failures, rate limits and server errors remain retryable. Callback verification errors retain the order ID on the result page for follow-up.

An expired hold is released atomically. A later verified payment reacquires inventory if all lines remain available. If any line is unavailable, payment stays paid and the order enters manual inventory review without partially consuming other lines. The result page explains that preparation needs review. An operator must resolve inventory or a refund; the software does not claim an automatic refund occurred.

## Fulfillment and recovery

Schedule `POST /api/cron/fulfillment` every minute with `Authorization: Bearer <CRON_SECRET>`. Configure the scheduler to allow enough time for the bounded batch and avoid overlapping runs where possible. Each run:

1. Verifies due unpaid orders, including failed callbacks, using their stored authorities. Retry state is persisted before remote requests.
2. Releases expired inventory reservations.

The worker processes at most 25 payments and 100 expired holds per run. Network calls have 20-second deadlines. Monitor worker errors and payment review. Unpaid orders older than seven days enter payment review after a successful gateway query; gateway outages remain retryable.

## Manual postpaid shipping

Tipax remains the shipping carrier shown in checkout and customer orders. Shipping is پس‌کرایه: the recipient pays the courier on delivery. The existing packaging fee remains part of the online payment. No courier credentials, parcel profile, API booking, tracking lookup or retry worker is needed.

After payment, an order with consumed inventory stays in `fulfillmentStatus=pending` and order status `processing` until staff arrange shipping. In `/admin/orders`, enter the tracking code and mark the order shipped; this completes fulfillment. Update it to delivered after delivery. Customers can see the manually entered tracking code in their account.

Existing tracking codes and shipping records are retained. Old automated booking attempts are no longer polled or retried. For any existing order with an uncertain shipment, staff should check their shipping records before arranging delivery. The admin form accepts these orders once payment is verified and inventory is consumed. Inventory/payment review still blocks shipment updates until resolved. The old API reconciliation command has been removed.

## Deployment and legacy migration

1. Confirm transaction-capable MongoDB, set gateway settings and an HTTPS `APP_BASE_URL`.
2. Stop old application workers before migrating; do not run the old decrement-after-payment code concurrently with the reservation lifecycle.
3. Preview with `npm run orders:migrate -- --env=production`. Back up the target database using the deployment's normal process, then apply with `npm run orders:migrate -- --env=production --apply`.
4. The migration creates indexes without dropping existing indexes, places legacy unpaid orders into payment recovery with no claimed reservation, and marks legacy paid orders for review. It never guesses whether the old implementation already decremented inventory or booked a shipment. Reruns are safe.
5. Deploy the application and enable the authenticated worker schedule. Resolve the manual legacy queue before treating those orders as fulfilled.

Do not roll back to code that ignores `reservedStock` while holds or pending fulfillment exist.

## Staging verification

For the October 12, 2026 production amount-limit rejection, successful small live request, Persian support request, and server-side diagnostic command, see [ZarinPal diagnosis](zarinpal-diagnosis-2026-10-12.md). The production failure is code -9 for exceeding 1,000,000,000 Rials; the separate development-machine IP rejection is not the production cause.

Use a dedicated database and deployment. Create ignored `.env.staging.local` with the same configuration as the deployment, including `DEPLOYMENT_ENV=staging`, `CHECKOUT_ENABLED=true`, `STAGING_VERIFICATION=true`, `ZARINPAL_SANDBOX=true`, HTTPS `APP_BASE_URL`, `CRON_SECRET`, MongoDB credentials. Do not point the staging verifier at customer orders or a production database.

`npm run staging:check` checks required configuration, live MongoDB ping/topology without contacting a courier. It never prints credentials. A passed preflight is not proof of a completed payment.

Prepare a local JSON checkout payload with real staging product IDs and a test recipient. Do not commit recipient data:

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

The verifier checks persisted reservation, amount/authority, paid reference, consumed inventory, postpaid shipping terms with pending manual fulfillment, repeat verification, and the Persian result page. Keep the test products isolated from other checkouts and inventory edits during the run. It preserves test orders/evidence for investigation; it does not create shipments, refund payments or delete database records. Sandbox checkout may require human interaction; no success is fabricated. Evidence contains order/provider references but no credentials or recipient address; keep it private.

## Verification recorded September 18, 2026

- Live configured MongoDB: ping passed; topology supports transactions. No migration or order mutations were run against this database.
- ZarinPal merchant ID and `APP_BASE_URL`: missing. Live payment/redirect/callback success remains blocked.
- Local integration suite uses a new temporary `mongod` replica set, with provider responses intercepted in-process. It exercises real MongoDB transactions and crash/concurrency behavior, but does not prove provider acceptance.
- Browser tests mock catalog/category reads; they cover UI behavior, new content routes, validation failures and worker authorization. They are not live gateway tests.

## Verification recorded September 28, 2026

- The local merchant ID is present and has UUID format. The effective local configuration uses `ZARINPAL_SANDBOX=true` and `APP_BASE_URL=http://localhost:3000`.
- The configured MongoDB passed a read-only ping/topology check and supports transactions. Customer orders and inventory were not modified.
- A complete payment passed against the actual ZarinPal sandbox using a separate local Next.js server and a temporary MongoDB replica set: checkout request, saved authority, payment page, sandbox completion, callback verification, persisted receipt, inventory consumption, repeated verification, callback replay and the Persian success page. The test order totaled 109,000 Tomans, including packaging; no real money was charged. Temporary database records were removed afterward.
- A sandbox defect was reproduced: requests containing optional mobile or email metadata returned code 100, but their hosted StartPay pages returned HTTP 500. Requests without those fields opened successfully. The client now omits contact metadata in sandbox mode and retains it in live mode.
- A separate live request using the configured merchant and the documented public callback origin (`https://lapiran.com`) returned HTTP 422, code `-10`, message `Terminal ip not valid.` No live authority was issued or payment completed. This proves rejection from the development machine, not rejection from Liara. Test from the registered deployment server or update the terminal's permitted server IP in ZarinPal before claiming live payment acceptance.
- Production still needs an explicit `ZARINPAL_SANDBOX=false` and the public HTTPS `APP_BASE_URL`. Local environment files were left unchanged; these fixes have not been deployed.
