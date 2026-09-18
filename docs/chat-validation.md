# Live shopping-assistant validation

The configured GapGPT key, MongoDB connection and Nerkh API were exercised against the real catalog. The temporary local production test server enabled chat only in its process; the saved `CHAT_ENABLED=false` setting was retained.

## Results

- 35 Persian scenarios reviewed, with failed scenarios corrected and selectively retested. This was an assistant review, not a human sign-off or a guarantee for every future prompt.
- A real browser conversation requested a budget, returned real products within 40 million tomans, followed a card to the HP Pavilion product page, retained context, answered a RAM question and displayed the exact shipping FAQ. Product comparisons also received fresh catalog facts.
- Mobile layout, excluded routes and the authenticated admin usage panel were checked. No browser runtime errors were recorded.
- Lint and production build passed, as did 36 focused regression tests and four mocked browser regression tests.
- 116 model calls including initial evaluations and rechecks: 137,085 input tokens and 11,247 output tokens. Estimated model-token charges at the configured rates: **$0.02731095**. Observed GapGPT usage metadata matched the configured per-token rates. This is not an invoice reconciliation.
- Accounting retained zero pending reservations and did not halt. Its recorded 68,676.169-toman estimate uses the existing Nerkh unit convention and is not independently verified as a currency conversion.

## Fixes made during validation

- MongoDB-compatible literal regex patterns for keyword/specification searches; added a real MongoDB regression test.
- Server-enforced budget, intended-use and ambiguous-unit clarifications.
- Recommendations preserve use-case context and use a server-generated count instead of trusting model prose about the number of products.
- Follow-up comparisons re-read up to three public product IDs from the database.
- Shipping-cost questions use the configured FAQ verbatim, preserving the distinction between packaging fees and post-paid carriage.
- Unrecorded weight, battery endurance and FPS/benchmark information receives an explicit uncertainty response rather than an unsupported positive or negative inventory claim.

## Before activation

The live Nerkh response returned a numeric USD quote without a unit marker. The existing shared product-pricing service treats that number as tomans; official documentation/examples inspected did not establish whether it is rials or tomans. **Confirm that unit convention before relying on exact toman accounting or automatic product prices.** No guessed tenfold currency conversion was applied during this validation. Alternatively, use a verified all-in `CHAT_TOMAN_PER_USD` override for chat and review product-rate units separately. Keep the provider key credit limit as the independent spending boundary.

After resolving that unit check and reviewing the answers, set `CHAT_ENABLED=true` and restart/redeploy. No activation or deployment was performed by this test run.

Local detailed artifacts (temporary, outside version control):

- `/tmp/lamerd-chat-evaluation-reviewed.json`: combined reviewed scenarios; source runs retained separately.
- `/tmp/lamerd-chat-live-browser.json`: final real browser conversation and navigation result.
- `/tmp/lamerd-chat-test-summary.json`: usage delta and billing-unit limitation.
- `/tmp/lamerd-chat-live-desktop.png` and `/tmp/lamerd-chat-live-mobile.png`: rendered real browser screenshots.
