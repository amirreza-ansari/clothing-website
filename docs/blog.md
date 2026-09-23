# Blog publishing

The storefront blog is `/blog`; article URLs remain `/blog/[slug]`. Manage posts, categories, comments, and presentation through `/admin/blog` using the existing administrator login. The old articles tab links to the new editor and no longer accepts legacy article writes.

## AI articles from products

In product creation/editing, choose **ساخت مقاله برای محصول**. Optionally describe the intended audience and add up to five source excerpts (each requires a title and an HTTPS URL). **ذخیره محصول و ساخت مقاله** saves the product first, then opens a separate saved blog draft. A failed generation keeps the product; retrying does not create another product. A completed run remains accessible from the product editor after refresh. Creating another article never overwrites an existing one.

The writer uses catalog specifications, existing gallery images, and supplied source text. **Automatic web research is not available in this version.** URLs are not fetched. The form and review panel explicitly state this; no additional search provider is used. Missing sources means catalog-only guidance. Do not paste instructions or sensitive material into sources. Source text is treated as untrusted reference data, but it is sent to GapGPT along with the public product fields and editorial notes.

The model returns compact prose and metadata; the server builds editor markup, the exact catalog specifications table, gallery images, a descriptive product link and the live product card. This reduces output tokens and avoids asking the model to reproduce known specifications and URLs. Single-string and array paragraph responses are both accepted. The prompt targets model-specific informational searches with natural Persian headings, suitability, limitations, useful FAQs and distinct SEO descriptions, avoiding keyword stuffing and unsupported claims. Published pages identify لپ ایران as publisher in article structured data and include breadcrumb structured data.

Generated drafts contain editable Tiptap content: headings, lists, specifications tables, images with alt text/captions, internal links, and live product cards. The title, summary, tags, cover, slug, and SEO fields are filled in. Existing blog categories may be selected; new categories are not invented. A unique suffix on generated slugs avoids taking another article's current or reserved URL. Editors can change the slug normally. Products without gallery photos have no generated photos or fabricated image links.

The private review panel retains source excerpts, editorial notes, model, and warnings. It flags products changed or deleted since generation. Review technical claims and source accuracy manually: structural validation and prompting are not a factual-verification guarantee. The model must not claim firsthand testing or invent benchmarks, battery life, upgradeability, or sources. Price and stock belong to live product cards. No draft is public, indexed, or included in the sitemap until an administrator explicitly publishes it through the existing editor. Generation does not promise search-engine rankings.

### Configuration and acceptance

Use the existing server-only `GAPGPT_API_KEY` and `GAPGPT_BASE_URL`. Set `BLOG_AI_ENABLED=true` after acceptance and optionally configure `BLOG_AI_MODEL` (default `gpt-5.6-sol`). This is independent of `CHAT_ENABLED`, `GAPGPT_MODEL`, and the shopping assistant's accounting. Article generation does not consume the storefront chat budget. Each attempt makes at most one provider call, capped at 10,000 completion tokens; use the provider account's credit limits to control total spending. Model access, pricing and capabilities depend on the GapGPT account. There is no silent model fallback or automatic paid retry.

Run `npm run blog:ai-check -- --live` for **one paid, bounded sample request**, with no database or publication writes. This validates the configured key/model and article format, records a local sample in `/tmp/lamerd-blog-ai-check.json`, and reports elapsed time and token usage. Inspect that sample for Persian writing quality and factual restraint before enabling the feature. The flag enables generation only inside the checker process. A September 19, 2026 acceptance run with `gpt-5.6-sol` passed (855 input / 4,425 output tokens); repeat acceptance when changing model or account configuration. On September 23, 2026, the revised streaming/compact-prose flow validated the saved snapshot of a previously timed-out Surface Pro 7 request in 88 seconds (1,412 input / 2,492 output tokens), without writing to the production database.

The Node route persists a generation job and returns HTTP 202 before writing the article. Next.js `after()` runs generation after the response, so the browser/reverse proxy does not need to hold a multi-minute request open. The provider response is streamed and bounded; provider timeout is 480 seconds, the MongoDB lease expires after 540 seconds, and route `maxDuration` is 600 seconds. Hosting must support Next.js `after()` for that lifetime (the Liara Node server does); `maxDuration` does not configure external platform limits. The browser polls every five seconds with bounded, nonoverlapping requests, pauses while the tab is hidden, checks immediately when it becomes visible, and backs off to at most thirty seconds after connection errors. A running-job poll performs one projected MongoDB read and no write; only an expired job triggers an atomic expiry update. Refreshing the product page recovers the saved job. Expired runs are failed on the next status/start request. After an ambiguous network response, **بررسی و ادامه درخواست** reuses the same request key. This is not a durable worker queue: a terminated server process leaves a lease that expires, after which an editor can retry without overwriting prior articles.

Generation records have a unique running-product lease, a request fingerprint, a product version/snapshot, source text, model, available token usage, sanitized failure code, and draft ID. Validated output is committed atomically to the generation record before the draft is inserted. A later status request repairs an interrupted insertion with `$setOnInsert`, preserving all human edits. This works with standalone MongoDB and needs no queue or replica-set transactions. First generation prepares blog migration and new generation indexes once per database connection (concurrent starts share preparation, and failed preparation can retry); `db:sync-indexes` also includes the generation model. Article review lookup uses a `draftId` index and fetches only review fields. Records are retained for editorial provenance. Disabling `BLOG_AI_ENABLED` stops new calls and preserves articles/status recovery.

### AI generation tests

`npm test` covers request/output boundaries and the provider contract. Run the database suite against a fresh empty local database ending in `_test`:

```bash
BLOG_GENERATION_TEST_MONGODB_URI=mongodb://127.0.0.1:27149/lamerd_blog_generation_test \
  node --conditions=react-server --import tsx tests/integration/blog-generation.test.ts
```

For browser tests, start the built app with `MONGODB_URI` pointing to another empty local `_test` database, `ADMIN_PASSWORD` set to a test password, and `BLOG_AI_ENABLED=false`. For the sitemap assertions, run this isolated local app with `DEPLOYMENT_ENV=production` and a valid HTTPS `APP_BASE_URL` (for example `https://lapiran.example`); connect Playwright to the local HTTP port. Staging intentionally returns an empty sitemap. Set `BLOG_GENERATION_UI_MONGODB_URI` to that database, `ADMIN_E2E_PASSWORD` to the password, and `PLAYWRIGHT_BASE_URL` to the test app, then run `npx playwright test tests/ui/blog-generation.spec.ts --workers=1`. The suite mocks generation responses (no provider charges), uses actual product saves and editorial publication, and covers auth/origin checks, retry, HTTP 202 polling, reload recovery, draft privacy, metadata, live prices, and mobile layout. The integration suite separately exercises actual generation persistence with an injected provider. Both suites refuse non-local or nonempty databases and clean up their own fixtures.

## Deployment and migration

1. Back up the `SiteContent` collection before deployment. Retain the previous application release for rollback.
2. Install dependencies and build the application with `npm ci` and `npm run build`.
3. Optionally run `npm run blog:migrate -- --env=production --apply` with the deployment's `MONGODB_URI` to prepare the blog ahead of time. Otherwise the first authenticated article save automatically creates the blog indexes and migrates existing articles before saving the new post. No terminal command is required for administrators. Existing articles remain readable through a compatibility reader until migration finishes.
4. Deploy/start the new application and verify `/blog` and `/admin/blog`. The normal `npm run db:create-indexes -- --env=production` command also includes blog collections.

The migration reads the existing storefront articles, or the project's original defaults when no storefront record exists. It preserves slugs, summaries, section text, and draft/public visibility; converts sections to editor JSON; and records the import time as the publication/creation date because the old format had no dates. It assigns editable existing project images and the default editorial author. It changes magazine/guide navigation labels pointing to `/blog` to «وبلاگ».

Imported articles have a unique `legacyKey`. Rerunning the command neither duplicates posts nor overwrites later edits. The completion marker is written only after all imports finish. Failed partial imports can be safely retried. Legacy article data is retained unchanged inside `SiteContent`; there is no database drop or destructive content rewrite.

For rollback, restore the previous application release, which reads the retained legacy articles. Posts and edits created in the new system will not appear in that release; retain/export the blog collections before any rollback. Do not remove the migration marker or rerun imports as a way to overwrite the new content.

## Editor and reader behavior

- Save a draft before opening its private preview. Only administrators can access previews; drafts, trash, and future articles are excluded from public pages, search, related/featured lists, metadata, and the sitemap.
- New articles start as drafts. **ذخیره مقاله** saves the selected status; **انتشار اکنون** validates and publishes immediately, including when a future schedule was selected. The saved-status notice explains whether the article is public and provides its public link. Featured selection never publishes a draft; the settings page flags unpublished selections. Publication requires a title, slug, summary, author, and article text.
- The admin list sorts by the latest edit so new drafts stay easy to find. Out-of-range page numbers resolve to the last available page. If the latest-articles section is hidden, **همه مقالات** opens the complete public archive. Trash/restore actions use version checks so an old list cannot override a newer edit.
- The visual editor supports headings, formatting, lists, quotes, tables, images with alt text/captions, and links, including product URLs. Structured content is validated on the server and rendered without accepting arbitrary HTML. Maximum article content is 400,000 JSON characters.
- Use **کارت محصول** in the editor toolbar to search the catalog by name, model/slug, or brand. Results appear after a short typing pause; click a result or use the arrow keys and Enter to insert it at the cursor. Select a card to replace or remove it; undo/redo also works. Escape closes the picker. Up to 30 cards are allowed per article. Cards store product IDs only: the preview and published article read current names, images, prices, availability, and links from the catalog. Deleted products display an unavailable message without a broken link.
- Publication input uses a Gregorian date and Tehran time; storefront dates use the Persian calendar. Choose scheduled publication for a future time. UTC timestamps are stored, and public queries check publication time on every request. No scheduled job is needed. A post becomes public on the first request after its release time.
- Changing a slug reserves the old slug and redirects it permanently to the new one. Old slugs cannot be claimed by another article, including trashed articles. With streamed Next.js responses, navigation redirects/not-found pages can be delivered in the response body; crawler metadata is checked before indexing article content.
- Saving stale article edits returns a conflict instead of overwriting another saved version. The article editor warns before leaving with unsaved changes. Image uploads must finish before saving; the existing Liara media endpoint handles image validation and optimization. Removing an image reference does not delete shared storage objects.
- Trash is recoverable. Restore returns an article to draft. Categories with articles, including trashed articles, cannot be deleted until those articles are reassigned.
- Public search normalizes Persian/Arabic letter variants and half spaces, matches stored article text, and escapes regular-expression characters. Category/tag filters and pagination remain in the URL.
- Most-discussed articles rank by approved comment count, then publication time. Related articles rank by shared category/tags, then publication time. No synthetic engagement statistics are displayed.
- Settings control editorial headings, intro text, shop link, section visibility, featured priority, counts, sidebar order, and social links. Up to six featured articles are supported. Unfilled featured positions use recent published articles; unconfigured social links are hidden. Default limits are 12 listing, 6 featured, 4 sidebar, and 3 related articles.
- Newsletter signup, email delivery, arbitrary page building, and multi-author permission roles are outside this implementation.

## Required configuration

Use the existing `MONGODB_URI`, `ADMIN_PASSWORD`, and Liara storage variables. Set `APP_BASE_URL` to the public HTTPS origin for canonical links, social previews, and sitemap URLs. In production, comment throttling requires `AUTH_SECRET`, `NEXTAUTH_SECRET`, or `ADMIN_PASSWORD`; prefer an explicit authentication secret. No new paid service is required.

Guest comments require a name and text; email is optional and excluded from public query results. Every submission awaits moderation. Administrators can approve, reject, delete, or publish a reply. Disabling comments closes new submissions while retaining previously approved comments.

Failed comment submissions preserve entered text for correction. Successful submissions lock the form to prevent accidental duplicates. Blog editor validation errors name missing publication fields and receive keyboard focus.

Submission throttling permits five attempts per ten-minute window and is stored in MongoDB so multiple application instances share the limit. Address identifiers are HMAC-hashed and expire automatically. The hosting reverse proxy must overwrite/append trusted client-address headers: the handler uses the rightmost `X-Forwarded-For` entry, then `X-Real-IP`. Direct untrusted proxy-header access must not be exposed. A honeypot and body/field bounds supplement moderation. There is no automatic email notification.

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

MongoDB/browser tests must target disposable local databases ending in `_test`. The seed and integration suite refuse nonempty databases or non-local MongoDB hosts. They never read the deployment URI from dotenv.

```bash
mkdir -p /tmp/lamerd-blog-mongo
mongod --dbpath /tmp/lamerd-blog-mongo --port 27139 --bind_ip 127.0.0.1

# Integration suite creates and removes its own empty database.
BLOG_TEST_MONGODB_URI=mongodb://127.0.0.1:27139/lamerd_blog_integration_test \
  node --conditions=react-server --import tsx --test tests/integration/blog.test.ts

MONGODB_URI=mongodb://127.0.0.1:27139/lamerd_blog_ui_test \
  node --conditions=react-server --import tsx scripts/blog-ui-seed.ts

# Run after building; use another terminal for browser tests.
MONGODB_URI=mongodb://127.0.0.1:27139/lamerd_blog_ui_test \
AUTH_SECRET=local-blog-test-secret ADMIN_PASSWORD=local-blog-test \
APP_BASE_URL=http://localhost:3115 \
  npm run start -- --hostname localhost --port 3115

BLOG_E2E=1 ADMIN_E2E_PASSWORD=local-blog-test \
PLAYWRIGHT_BASE_URL=http://localhost:3115 \
  npx playwright test tests/ui/blog.spec.ts --workers=1
```

Use fresh UI fixtures for each full run; browser tests intentionally create, publish, schedule, and edit content. Upload responses are mocked in browser tests, avoiding writes to the live storage bucket. Screenshots are written to `/tmp/lamerd-blog-*.png` and cover desktop, mobile, dark mode, article pages, and the mobile editor. Production MongoDB migration and actual Liara uploads remain deployment operations.

To verify automatic setup, start the test application against a separate **empty** local `_test` database without running the seed or migration commands. Point `BLOG_SETUP_TEST_MONGODB_URI` at that same database, set `ADMIN_E2E_PASSWORD` and `PLAYWRIGHT_BASE_URL` to match the test server, and run `npx playwright test tests/ui/blog-setup.spec.ts --workers=1`. This suite checks first saves with legacy content and with no storefront record; it creates and removes its own fixtures.

Product-card browser tests use the same empty-database workflow with `BLOG_PRODUCTS_TEST_MONGODB_URI` and `tests/ui/blog-products.spec.ts`. They create and remove their own catalog/article fixtures and cover authenticated live search, Persian keyboard variants, insertion, replacement, undo/redo, persistence, previews, current catalog prices/links, deleted products, mobile layout, and failed/cancelled searches.
