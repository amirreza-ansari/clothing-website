# Blog publishing

The storefront blog is `/blog`; article URLs remain `/blog/[slug]`. Manage posts, categories, comments, and presentation through `/admin/blog` using the existing administrator login. The old articles tab links to the new editor and no longer accepts legacy article writes.

## Deployment and migration

1. Back up the `SiteContent` collection before deployment. Retain the previous application release for rollback.
2. Install dependencies and build the application with `npm ci` and `npm run build`.
3. Optionally run `npm run blog:migrate` with the deployment's `MONGODB_URI` to prepare the blog ahead of time. Otherwise the first authenticated article save automatically creates the blog indexes and migrates existing articles before saving the new post. No terminal command is required for administrators. Existing articles remain readable through a compatibility reader until migration finishes.
4. Deploy/start the new application and verify `/blog` and `/admin/blog`. The normal `npm run db:sync-indexes` command also includes blog collections.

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
