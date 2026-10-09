# OTP login and Kavenegar

Customers use `/login` for both registration and sign-in. A new verified customer
continues to profile setup; returning customers continue to the validated `next`
path. Successful login creates the session and redirects outside the error handler.
A failed or expired code never creates a session.

## Code lifecycle

- Six digits, valid for five minutes, with a one-minute resend cooldown.
- Both deadlines come from the server. The screen adjusts for the device clock and
  recalculates remaining time after the tab is resumed.
- Only the hashed code is stored. Verification atomically consumes the active code.
- Five wrong guesses exhaust a code. Existing per-account and IP rate limits also apply.
- Resending after the cooldown replaces the earlier code; failed sends clear it.
- Requesting during the cooldown resumes the current challenge without another SMS.
- Persian, Arabic-Indic and Latin digits work. Code boxes support paste, SMS autofill,
  automatic focus movement, backspace and arrow keys. Changing numbers needs no reload.

`otpResendAt` is an optional field on existing users. No manual data migration is
required. Restart/redeploy the application to load the new code and schema.

## Provider setup

Keep `KAVENEGAR_API_KEY`, all four `KAVENEGAR_*_TEMPLATE` names, `MONGODB_URI`,
and a stable `AUTH_SECRET` (at least 32 characters in production) configured in
Liara. Template values are approved template names, not the SMS body.

| Environment variable | Template placeholders |
| --- | --- |
| `KAVENEGAR_OTP_TEMPLATE` | `%token`: six-digit code; describe validity as five minutes |
| `KAVENEGAR_ORDER_PAID_TEMPLATE` | `%token`: order reference; `%token2`: numeric amount in tomans |
| `KAVENEGAR_ORDER_SHIPPED_TEMPLATE` | `%token`: order reference; `%token2`: tracking code |
| `KAVENEGAR_ORDER_DELIVERED_TEMPLATE` | `%token`: order reference |

For the payment template, write the unit in the template itself, for example
`مبلغ پرداختی: %token2 تومان`. Normal Kavenegar token fields cannot contain spaces.
The outbox also repairs older queued payment amounts that included separators and
the unit. Failed sends remain in the retry queue; accepted messages retain their
provider message ID. Provider acceptance does not itself confirm handset delivery.

On October 9, 2026 a read-only check of the configured account confirmed that the
API key was accepted and credit was available. The OTP, paid and shipped templates
were approved. The delivered template was `PendingReview`; check its approval in
Kavenegar before expecting delivery notifications. The configured payment template
had no «تومان» unit, so add it after `%token2` and wait for any required approval.

Errors log the provider status without the API key, phone number or OTP. Common
provider statuses: 418 (credit), 424 (missing/unapproved template), 431 (invalid token).

## Checks

```sh
npm run lint
npm run typecheck
npm test
node --conditions=react-server --import tsx --test tests/integration/otp.test.ts
npm run test:otp:ui
```

The integration test starts a temporary local MongoDB. The browser runner requires
`mongod` and system Chromium, builds and starts a separate production app, and
substitutes a local Kavenegar service. It verifies real Server Actions, redirects,
sessions, wrong/expired codes, resend failure recovery and the mobile code-entry UI.
These tests do not send SMS messages or modify the configured live database.

After deployment, sign out (or use a private browser), request one new code on your
own phone, and confirm that a wrong code stays on login while the correct code
redirects without an error. Check resend after one minute and expiry after five.
