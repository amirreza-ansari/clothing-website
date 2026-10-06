# Liara production release

This repository is prepared for two managed **Next.js / Node.js 24** applications:
production and isolated staging. Existing database/storage resources may be reused
for production after verification. No cloud deployment or live provider acceptance
is implied by passing local tests.

## 1. Resources and configuration

Create the apps in the same application region/network as the database. The
`build.location` setting selects the build region, not the app region; the current
configuration uses `germany`.
Record both app IDs, the database names, bucket names and HTTPS origins in your
private release record. Do not put credentials in Git, CLI arguments, or tickets.

Staging needs its own database, bucket and auth/admin/cron secrets. A customer
preview can run without a merchant ID; provider accounts are needed only when
testing actual payment and shipping. Never point staging scripts at customer data. Confirm the
MongoDB deployment is a replica set or sharded cluster: checkout transactions have
no standalone fallback. A separate database on a verified cluster is sufficient.

Set environment variables in each Liara app **before building**:

| Variables | Required setting |
| --- | --- |
| `NODE_ENV` | `production` for both apps |
| `DEPLOYMENT_ENV` | `staging` or `production` |
| `APP_BASE_URL` | Canonical HTTPS origin, no path/query/credentials |
| `MONGODB_URI` | Explicit target database and correct `authSource` |
| `MONGODB_MAX_POOL_SIZE` | Optional integer 1–100; defaults to 20 application connections per Node process per database server |
| `AUTH_SECRET`, `CRON_SECRET` | Independently generated random values, at least 32 characters |
| `KAVENEGAR_API_KEY` and four `KAVENEGAR_*_TEMPLATE` values | Kavenegar API key plus approved OTP, paid, shipped, and delivered templates |
| `ADMIN_PASSWORD` | Unique password, 16–128 characters |
| `LIARA_ENDPOINT` | HTTPS S3 endpoint |
| `LIARA_BUCKET_NAME`, `LIARA_ACCESS_KEY`, `LIARA_SECRET_KEY` | Target bucket and scoped credentials |
| `LIARA_PUBLIC_BASE_URL` | Optional public HTTPS image base; retain existing image URLs |
| `CHECKOUT_ENABLED` | `true` (default); optional emergency stop for new payments only |
| `CHAT_ENABLED`, `BLOG_AI_ENABLED` | `true`; copy your existing working provider configuration |
| `AUTH_TRUSTED_IP_HEADER` | Empty until proxy header overwrite is verified |
| `NERKH_API_CODE` | Required if any products use dynamic pricing |
| `NERKH_API_RATE_UNIT` | `rial` for nerkh-api.ir (the service converts rates to Tomans); use `toman` only for a compatible toman-valued endpoint |

Use a password manager or `openssl rand -hex 32` to generate secrets independently.
Never use the example placeholders. Full optional provider settings are described
in `.env.example`; this file is documentation, not a production configuration.
For the customer preview, keep `GAPGPT_API_KEY`, `GAPGPT_BASE_URL`, `GAPGPT_MODEL`,
`BLOG_AI_MODEL`, and all existing chat budget/accounting settings from your working
local setup. Chat requires `NERKH_API_CODE` for exchange rates or an explicit
`CHAT_TOMAN_PER_USD`; its signing key can use `AUTH_SECRET`. Product autofill also
uses `GAPGPT_API_KEY`, independently of AI flags. These features do not depend on
ZarinPal. Enter credentials in Liara's environment panel, not source control.

Leave `ZARINPAL_MERCHANT_ID` empty for now. Shipping and payment pages remain
accessible, and the final payment request returns a clear Persian message without
creating an order or holding stock. When the live merchant arrives, set it in Liara,
set `ZARINPAL_SANDBOX=false`, and restart. No code change is needed. Set a sandbox
merchant and `ZARINPAL_SANDBOX=true` only when actually testing the sandbox.

Metadata, image origins and response headers depend on build-time configuration.
Rebuild after changing the origin, deployment environment or image origins.
Keep secrets server-only; never use `NEXT_PUBLIC_` for credentials.

Liara CLI uploads honor `.liaraignore`. It excludes every `.env*` file, local keys,
dumps, tests, all root `.next*` build directories, memory profiles and alternate lockfiles. This includes `.next-seo`, `.next-mentor`, and future isolated test builds. Use the CLI from this project
root; do not upload an unfiltered ZIP of your working directory.
Keep the runtime data exclusion anchored as `/data/`: an unanchored `data/`
also excludes `src/data/` and `scripts/data/`, causing missing-module errors
after upload even when the local build succeeds.

## 2. Local validation and data preparation

Use Node.js 24 and a clean checkout with the committed npm lockfile:

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run test:integration
MONGODB_URI=mongodb://127.0.0.1:1/build_check APP_BASE_URL=https://YOUR_STAGING_ORIGIN DEPLOYMENT_ENV=staging npm run build
```

Use a clean checkout without local `.env*` files for the build above. The build
must not depend on customer credentials. The build command deliberately sets an
unreachable MongoDB URI to catch accidental database reads during prerendering;
leaving it unset can hide these reads behind development defaults. Database-backed
pages, including `/support`, render at request time. The deployed app still needs
a valid `MONGODB_URI` and network access to MongoDB at runtime.
Integration tests create local replica
sets and require `mongod`. Four additional suites are opt-in via
`BLOG_TEST_MONGODB_URI`, `BLOG_GENERATION_TEST_MONGODB_URI`,
`BRANDS_TEST_MONGODB_URI`, and `CATALOG_SEARCH_TEST_MONGODB_URI`; give each a
**different disposable local database**. They delete test data. Browser tests may
also mutate admin data: run them only against isolated test/staging services.

Operational commands now require `--env=development|staging|production`.
Staging/production read only the exported process environment, or the one
explicitly selected `--env-file=/absolute/path`. A selected file overrides exported
variables. They never implicitly load `.env.local`. The configured
`DEPLOYMENT_ENV` must match the selected target. Environment files stay private.

```sh
npm run production:check -- --env=staging --env-file=/PRIVATE/staging.env
npm run orders:migrate -- --env=staging --env-file=/PRIVATE/staging.env
npm run blog:migrate -- --env=staging --env-file=/PRIVATE/staging.env
npm run brands:migrate -- --env=staging --env-file=/PRIVATE/staging.env
```

Preflight is read-only: checks settings, ping, transaction topology and model
indexes; missing collections/indexes fail until initialized. It does not prove
provider acceptance or perform a transaction/write probe. It validates the enabled article provider URL/model and MongoDB pool setting using the same validation as runtime. Keep its result in the
release record. A preview without a merchant can pass without payment/shipping credentials.
Check that catalog products, prices, stock, business content and support contacts
are real; do not publish demonstration inventory or articles accidentally.

Before production mutations: take a Liara database backup, restore it into a
separate database, and verify product/order counts and representative records.
Review migration previews. Stop legacy workers before migrating order lifecycle
code. Then run only the necessary migrations with `--apply`, and create indexes:

```sh
npm run orders:migrate -- --env=production --env-file=/PRIVATE/production.env --apply
npm run blog:migrate -- --env=production --env-file=/PRIVATE/production.env --apply
npm run brands:migrate -- --env=production --env-file=/PRIVATE/production.env --apply
npm run db:create-indexes -- --env=production --env-file=/PRIVATE/production.env
npm run production:check -- --env=production --env-file=/PRIVATE/production.env
```

Do not run `db:seed*` against production. `db:sync-indexes` is restricted to the
explicit development target because it can drop indexes. Additive index creation
fails on conflicts/duplicate data; resolve those with a reviewed migration rather
than dropping indexes blindly. Migration previews are summaries, not permission to
replace live data. Existing login sessions are invalidated by this release.

## 3. Deploy and verify

Use the pinned CLI version whose configuration schema was checked for this release:

```sh
npx @liara/cli@9.5.1 login
npx @liara/cli@9.5.1 deploy --detach --app YOUR_STAGING_APP
# After staging acceptance, from the same reviewed commit:
npx @liara/cli@9.5.1 deploy --detach --app YOUR_PRODUCTION_APP
```

`liara.json` defaults to app `lapiran`; use `--app` to select a different target.
With the Liara CLI installed, `npm run deploy` submits that app using `--detach`.
For another target, use `npm run deploy -- --app YOUR_STAGING_APP`.
Detached deployment skips CLI build-log polling, which can crash in CLI 9.5.1's
`got` dependency with `The onCancel handler was attached after the promise settled`.
Submission success does not mean the build or rollout succeeded: check the release
status and build logs in the Liara console before continuing verification.
It explicitly selects the `next` platform with `next.nodeVersion="24"`, matching
`package.json`'s Node.js engine requirement. The local CLI's Node version and
`package.json` alone do not select the managed Next.js runtime.
The managed platform runs the build/start scripts. The app listens on port 3000.

### Build performance

`npm run build` uses Turbopack; `npm run build:webpack` is the fallback. TypeScript
validation remains enabled. The footer defers database reads until request time,
including when Next.js renders its 404/error routes during a build. A build must
succeed with the unreachable database URI shown above.

`build.cache=true` explicitly retains Liara's build cache. Avoid `--no-cache` for
routine releases. `.npmrc` skips the install-time audit request and funding output;
run `npm audit --omit=dev` explicitly when reviewing dependencies. Keep the npm
lockfile stable unless dependencies actually change. `.liaraignore` excludes
development artifacts, documentation, local secrets and alternative package
manager configuration, while preserving application data under `src/data/`.

Liara's image-layer cache and Next.js's `.next/cache` are different. Do not upload
your local `.next` directory or assume a warm compiler cache on the managed
builder. The standalone output includes only traced runtime dependencies, plus
the health/cron scripts explicitly included in `next.config.ts`.

### Runtime efficiency and article generation

Each Node process reuses one MongoDB client. `MONGODB_MAX_POOL_SIZE` defaults to
20, with no minimum idle connections, a 60-second idle timeout and a 10-second
connection checkout deadline. This bounds database sockets and queued request
waits on smaller Liara plans. Increase the limit only when measured contention
justifies it and the database connection allowance can accommodate every replica;
driver monitoring sockets are additional. These settings do not impose a query
execution timeout or close an active operation.

Product article generation persists a job, returns HTTP 202, and runs through
Next.js `after()` on the managed Node server. Browser requests remain short;
`maxDuration=600` is execution metadata, not a proxy timeout setting. The provider
stream deadline is eight minutes and the job lease is nine minutes. A running
status request uses one projected read and no write; source excerpts and product
snapshots are excluded. Index/migration preparation is shared per connection,
and article review uses the `draftId` index. The browser polls every five seconds,
pauses in hidden tabs and backs off after network failures.

Run the additive `db:create-indexes` command above to prepare the new `draftId`
index before accepting traffic. Avoid restarting or deploying while an article
is actively generating. A deployment can terminate an in-flight `after()` callback;
the replacement process cannot resume the provider stream. The saved lease then
expires and the administrator can retry. Committed results still recover their
drafts on the next status check without overwriting editorial changes. There is
no automatic paid retry or new queue service in this release.

Keep the managed Next.js runtime for this release so its cron support remains
available. A prebuilt Docker runtime would also need its own scheduler and a
compatible Linux build environment. It is not part of this deployment path.

Separate upload, package installation, compilation and rollout times when reading
the remote log. Faster compilation cannot resolve a builder stuck before npm
starts. The previous timeout evidence and builder-region workaround below still
apply until a successful remote rollout is observed.

`next.modifyConfig=false` preserves the checked-in `next.config.ts` during Liara
builds. That file explicitly sets `output: "standalone"`, so Liara does not need
to generate a separate `next.config.js`. Keep these settings together: a generated
config can shadow the TypeScript config and lose image origin restrictions and
response headers. The build log should report loading `next.config.ts`.

If admin images load but storefront images fail, compare the original storage
URL with its `/_next/image` request. A `400` response saying `"url" parameter is
not allowed` indicates the deployed image allowlist does not match the URL.
Keep `images.remotePatterns` restricted to the configured storage origins and
rebuild after changing storage settings. A `/images/products/...` URL instead
requires a real file under `public/images/products/`; old seed records can contain
missing paths. Replace or remove those entries in the product editor and save the
product; changing the remote allowlist cannot restore absent local files.

Storefront product images also retry the original URL once if Next.js image
optimization fails. This lets browsers load public storage images as the admin
editor does; the unavailable-image placeholder appears only if the original
also fails. Successful optimized requests continue using responsive images.

If installation fails before the Next.js build, check the remote Node/npm versions
in the deployment log first. An `EBADENGINE` warning showing Node 22 means the
Node 24 configuration was not applied. Keep the committed `package-lock.json`;
deleting it changes dependency resolution and does not diagnose npm's
`Exit handler never called!` error.

The install failure also occurred on the Node 24 builder while using Liara's
package mirror. `next.mirror=false` now bypasses that mirror; the same lockfile
installed successfully from the public npm registry in a local Node 24 check.
This is a diagnostic workaround, not confirmation of a mirror outage.
On September 21, 2026, releases v14 through v16 timed out; v16's build output
stopped after cached builder initialization steps without an npm or Next.js error.
`build.location="germany"` now selects the Germany builder to try a different
download path while the mirror remains disabled. Liara documents package download
restrictions for the Iran builder. The logs do not establish that these restrictions
caused the timeouts, and this configuration has not yet been verified by a remote build.
Use `npm run deploy`, then inspect the console's build logs. If it times out at the
same point, ask Liara support to inspect the builder; the reference failed release
is v16 (`6ab152b37beea460e6dec19d`). If npm reports an error, obtain its named debug
log before changing dependencies. A local install does not verify the builder's
network access or npm version.

Attach the domain in Liara, apply the DNS records displayed there, issue TLS, and
redirect HTTP and alternate hostnames to the canonical HTTPS origin. Confirm
Server Actions work through this proxy without broadening allowed origins.

The platform health check calls `/api/health/live`. Monitor `/api/health/ready`
separately: it returns 503 on invalid settings or a failed database ping, with a
three-second response deadline and no sensitive details. An unhealthy database
should not trigger an endless application restart cycle.
Liara health-check durations are milliseconds. Its deployment API rejects
`startPeriod` values above `3000`; the configured three-second start period and
five-second interval allow the first check after roughly eight seconds.

Two cron entries invoke `/app/scripts/cron-request.mjs`: fulfillment each minute,
pricing every five minutes. Check the deployed path, environment inheritance and
cron logs after the first deployment. Requests go to localhost using `CRON_SECRET`;
secrets are not embedded in command arguments. MongoDB leases prevent overlapping
runs, including multiple app replicas. After a crash, a lease expires within an
hour. Existing order-level claims still enforce payment/shipment idempotency.
Cron requests have a 55-minute deadline; investigate long jobs rather than
manually deleting active leases. A skipped overlapping request is safe.
After setting `NERKH_API_RATE_UNIT=rial`, trigger one admin pricing refresh (or
wait for the first pricing cron run) so existing dynamic products are rewritten
from rial-based stored quotes to their correct toman prices.

Smoke checks after **each** deployment:

- Live and ready endpoints return 200; HTTPS redirects and secure cookies work.
- Home, product/category, search and cart render Persian/RTL and correct prices.
- SMS login, logout, favorites and admin login work; unauthenticated admin
  mutations return 401. Old/expired session cookies no longer authenticate.
- Shipping and payment pages work with a populated cart. Without a merchant, a
  valid `POST /api/payment/request` returns 503 before any order or inventory write.
  Callback/result/recovery paths remain available. Test chat and admin AI using
  the configured provider; missing payment credentials must not disable them.
- Staging has `X-Robots-Tag: noindex, nofollow` and disallows all crawling.
  Production sitemap URLs use the canonical origin; private pages have noindex.
- Upload a staging image, redeploy, and verify the same public image still loads
  and the test data persists. Test the configured S3/custom domain through Next
  image optimization, including pre-existing image URLs.
- Check mobile navigation, checkout availability, 404/error handling, and the
  browser console. Set `PLAYWRIGHT_BASE_URL` to the isolated production server to
  run browser checks; `/usr/bin/chromium` is the configured local browser.

## 4. Open checkout and operate

Provider setup remains a blocker for accepting real payments, not for deploying
and demonstrating the complete website. Complete the staging flow in
`payment-lifecycle.md` with `CHECKOUT_ENABLED=true` on staging and
`ZARINPAL_SANDBOX=true`. Test duplicate callbacks, stock consumption, cancelled
payments, expired holds, worker recovery and manual tracking-code entry.

For production set verified `ZARINPAL_MERCHANT_ID` and `ZARINPAL_SANDBOX=false`.
Set real support phone/email. Arrange Tipax shipments manually with پس‌کرایه,
then enter the tracking code and shipping status in the admin orders page.
No Tipax API credentials or parcel configuration is required.
Configure Kavenegar templates before launch. The fulfillment cron also drains the
SMS outbox, retries temporary Kavenegar failures, and exposes failed notifications
on the admin order screen for manual retry.
Run preflight with the intended `CHECKOUT_ENABLED=true` settings before activation.
Use a controlled launch window for one operator-authorized, low-value live purchase;
verify amount, receipt, one inventory decrement, order record and manual shipping workflow.
Keep the acceptance evidence private. Handle any cancellation/refund with the
providers explicitly. Close checkout again if acceptance fails.

Keep the previous release ID/commit and configuration snapshot. To pause new sales,
set `CHECKOUT_ENABLED=false` and restart (checkout pages still render); keep callbacks and cron running. Roll back
through Liara's release history only to code compatible with reserved inventory and
expiring sessions. Never roll back to decrement-after-payment code while holds or
pending fulfillment exist. Prefer a forward fix after data migrations; restoring a
database backup can lose newer paid orders and requires payment reconciliation.

Monitor HTTP 5xx/readiness, failed cron runs, oldest pending order/hold, manual
fulfillment/payment queues, dynamic price freshness, storage failures and capacity.
Review manual queues with `orders:reconcile -- --env=production ... list`; the
existing lifecycle runbook describes controlled reconciliation. Configure daily
backups and retain at least seven daily copies where the Liara plan supports it;
verify a restore before launch and monthly thereafter. Confirm the actual backup
schedule/retention in the console rather than assuming it is enabled.

Auth limits use shared MongoDB counters: OTP requests are limited to four per
mobile and eight per IP per 15 minutes; OTP verification is limited to ten per
mobile and twenty per IP; admin attempts remain limited to ten per IP.
Without a verified trusted IP header, everyone shares an IP bucket. Verify proxy
header overwrite before launch and only then set `AUTH_TRUSTED_IP_HEADER` to
`x-real-ip` or `x-forwarded-for`. Never trust a client-controlled forwarding header.

Reference documentation checked for this release: Liara Next.js deployment,
Node version selection, cron configuration, and the published CLI 9.5.1 schema.

## Local evidence — September 23, 2026

The Liara CLI 9.5.1 archive is 11,557,117 bytes (440 files), with the required
application data and health/cron scripts and no `.env*`, dependencies, or `.next*`
output. The earlier ignore list missed the local 440 MB `.next-seo` directory;
all isolated Next.js build directories are now excluded by one root pattern.

That exact archive passed a clean offline installation from the committed lockfile
and a Turbopack production build with an unreachable MongoDB URI and test-only
configuration. Compilation took 8.7 seconds and TypeScript checking 12.4 seconds
locally. The standalone runtime including static assets was about 71 MB.
Readiness, the actual health-check script, Persian fonts, image optimization,
article generation polling/reload recovery, draft editing/publishing, sitemap
inclusion and mobile layout passed against an isolated local database.

Lint, type checking and 169 unit tests passed. The default integration run passed
38 tests with five opt-in suites skipped; article persistence was additionally run
against its own disposable database and passed. It verifies one projected read
and no writes per healthy status poll, one index-preparation call across generation
requests, draft recovery, concurrent requests and the new review index. Four other
opt-in database suites were not run. The two article browser checks passed against
the built standalone server. The integration currency fixture now explicitly uses
rial inputs to match the provider contract; pricing behavior was unchanged.

No production deployment, production data mutation, or additional paid AI request
was performed for these deployment optimizations. Remote rollout, cloud networking
and live provider acceptance still require the deployment checks above.

## Local evidence — September 21, 2026

The deployment optimization was verified using clean temporary directories with
no `.env*` files and an intentionally unreachable MongoDB URI. Cold Webpack took
30.8 seconds; cold Turbopack took 15.1 seconds. A second Turbopack build from the
actual Liara CLI upload archive took 13.1 seconds, including TypeScript checking.
These are local measurements, not estimates of remote deployment duration.

The CLI archive was about 11 MB and contained the lockfile, npm settings,
`src/data/` and health/cron scripts, with no local secrets, dependencies or build
output. `npm ci` from that archive passed. The standalone runtime with public and
static assets was about 70 MB. Its health/readiness endpoints, product API,
unmatched-route 404 and image optimization passed against a disposable local
database. Chromium rendered the home, catalog, login and cart pages with Persian
RTL, footers and no browser runtime errors.
Browser smoke checks blocked image/external requests; local image optimization was
checked separately. Live storage/provider availability was not tested.

Lint, type checking and all 143 unit tests passed. Integration checks passed 39
tests and skipped five opt-in database suites. No live deployment, production
database changes or provider calls were made. Verify Liara's build/rollout logs,
runtime settings and cron execution after submitting the next release.

## Local evidence — September 20, 2026

A clean temporary checkout passed `npm ci` and the production Webpack build without
customer credentials. The updated unit suite passed 95 tests. The full 37-test
integration suite uses disposable local databases. Three production-server browser
checks passed with checkout pages accessible, chat configured as enabled, no
merchant ID, and final payment requests returning a clear error. Signup, admin
login, secure expiring cookies, catalog, search and image optimization also passed.
AI configuration was tested with fixture credentials; live provider calls were not
made. The earlier production dependency audit reported zero vulnerabilities.

These local checks do not verify Liara networking, live S3 credentials, TLS,
provider acceptance, backups or deployment persistence. The preview can be deployed
with AI enabled and no merchant ID; accepting actual payments requires the real
merchant and matching provider settings.
