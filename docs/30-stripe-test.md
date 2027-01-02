# 30 — Stripe payment links (with FEATURE_STRIPE test or live)

Owner request, 2026-10-28: «add stripe integration. i need to be able to send link to the customer this payment link will make him subscribe and automaticly give the assistant his comission. also this works for the renewal. the assistant contacts the customer and generates the payment amount based on the conversation with the customer» + «make a test build only for stripe» + «dont make stripe available for the normal production build» + «I want a new seperate build with stripe and all the features continue normally on the current build».

> Status: **go live (owner 2026-11-01, §4).** `FEATURE_STRIPE=live` is set in `deploy/staging/docker-compose.yml`, which is the PRODUCTION stack (api.ayatalbayan.com, docs/09). The production web build and the normal app have the pay-link buttons built in; they show, and every route but the signed webhook answers, only once an admin saves both keys in «التكاملات» and turns on «خدمة الدفع الإلكتروني» (§2). Nothing takes real money before a live key is saved there.

## 1. The flow

1. In a family chat, the assistant opens the one money entry, «اشتراك جديد» or «جدّد الاشتراك» (owner 2026-10-29: no separate «رابط دفع», no child names on the chat's buttons; the child is picked inside). She picks the child and fills the package (a renewal is prefilled from the child's last package), then «طريقة الدفع» → «دفع إلكتروني» (shown only in this build, for her own child; the normal build has the bank transfer only and no method picker). She sees the calculator price (`POST /sales/payment-links/quote`), types the amount agreed in the conversation, and creates the link (`POST /sales/payment-links`) with the form's own start day, «حلقات مستخدمة من الباقة» and «المعلم/ة». The API decides the kind: `renewal` once the student has a priced package, else `new`. The teacher is accepted for her own student only (403 `not_your_student` otherwise; the link alone is any student) and is assigned once the link exists, again on a retry of the same form. While a link is open, its package is not offered for «سجّل تحويلًا بنكيًا» (one package, never paid twice).
2. The API creates the package now, like the sales subscribe flow (catalog quote, the site's discount pills, the start-day rules, status `unpaid`), with one difference: **its price is the agreed amount**. Paying the link in full therefore makes the package paid, and the commission is computed on what the family paid. The agreed amount is free (> 0) unless the admin sets «أقصى خصم في روابط الدفع (%)» (integration key `STRIPE_MAX_DISCOUNT_PCT`, default empty = no limit). Any student may get a link (the 2026-10-28 any-student decision). The creation is audited.
   - **From the admin's student file** (phone): the unpaid package gets the same «رابط دفع بالبطاقة», for any student. The routes answer `payments.write` as well as `self.sales_money`; an admin's link credits nobody (`brought_by` takes only an assistant). While a package has an open link, both files show that link again instead of the button.
3. «إرسال في المحادثة» puts a text with the link `https://<API host>/pay/<token>` (env `API_PUBLIC_URL`) in the composer; she sends it herself (inside the 24-hour window; outside it the app says an approved template is needed first). «نسخ» copies it. A link made here is never sent by the platform; the one exception is the link of a finished package (§6), which the platform makes and sends by itself while its switch is on.
4. The family opens the page the API serves itself (`GET /pay/<token>`: a small Arabic RTL HTML page, no script, a strict CSP, `no-store`; first name, package, amount only; expired / paid / cancelled / processing say so), taps «ادفع الآن» → `GET /pay/<token>/checkout` creates (or reuses while open) a Stripe Checkout Session and redirects (303). Stripe comes back to `/pay/<token>/done` («تم استلام الدفع، شكرًا») or `/pay/<token>/cancelled` («لم يتم الدفع»): text only, the webhook alone records the payment. The web PayPage (web builds with `VITE_FEATURE_STRIPE=1`) still reads `GET /pay/<token>` as JSON (`Accept: application/json`). The link lasts 7 days; a session at most 23 hours and never past the link.
   - **Back to the app** (owner 2026-10-29; OTA + API only, no in-app browser): a pay link the test app opens itself (a chat bubble, or «افتح الرابط» after «رابط دفع») gets `?from=<Platform.OS>` (`android` or `ios`: the app says its platform, the API never reads the User-Agent, which Chrome's «Request desktop site» strips of `Android`); `GET /pay/<token>?from=android|ios` sets an HttpOnly cookie `ab_pay_app=android|ios` on `/pay/<token>` (a day: a Checkout Session lasts at most 23 h) that Stripe's redirect carries back. With it, `/done` and `/cancelled` add «العودة إلى التطبيق»: for `android` an `intent:` URL naming the test package (`com.ayatalbayan.admin.stripetest`; both apps share the `ayatalbayan` scheme) whose fallback is the same page with `?auto=0`, elsewhere `ayatalbayan://pay-done?token=…&r=…`. `/done` also tries it at once (a meta refresh; Chrome may refuse without a tap, so the button is the reliable path). The app's `/pay-done` (admins and sales) reads the link from `GET /sales/payment-links` (hers only), polls 2 s for a minute while it is still open (then «لم يصل تأكيد الدفع بعد» and «تحديث»), shows «تم الدفع» / «لم يتم الدفع» and «فتح ملف الطالب» (her tree's student file, which reaches the chat), and never asks Stripe. In a build without Stripe `/pay-done` redirects to `/`. A link opened from WhatsApp gets no cookie: its pages are unchanged.
5. Stripe calls `POST /webhooks/stripe`. Only a **verified** event fulfils: the payment is recorded on the link's package through the normal `PaymentsService` (method `card`, Stripe's `amount_total`, `recorded_by` = the assistant who made the link). The usual recompute makes the package active (a trial student becomes «مشترك»), and the existing commission triggers (migrations 272 / 751) credit her: on a **new** subscription of a student nobody brought and who has no other priced package, the student is first attributed to her (`brought_at` = the link's creation) so the first-package commission applies; otherwise `brought_by` is never changed (no takeover; a renewal follows the renewal commission rules of whoever brought the student). Before a new link, the unpaid packages of the student's earlier expired / cancelled links are cancelled, so they are never owed and never turn the new package into a «renewal». The link becomes «مدفوع» and she gets a bell row (in-app only).
6. «روابط الدفع» lists her links (open / paid / expired / cancelled); an open link can be cancelled (its open session is expired and its unpaid package cancelled with the admin's rules).

### Webhook events (all six must be enabled on the endpoint)

| Event | What happens |
|---|---|
| `checkout.session.completed` | `payment_status` paid → the payment (above). `unpaid` (an async method pending) → the link shows «قيد المعالجة», nothing recorded. |
| `checkout.session.async_payment_succeeded` | The payment (above). |
| `checkout.session.async_payment_failed` | The link is open again with a fresh session on the next click. |
| `charge.refunded` | One **refund payment** per Stripe Refund (listed with the Refunds API), so the paid rule and the commission re-evaluate exactly as for an admin's «استرداد». |
| `refund.updated` | A refund still pending at `charge.refunded` is recorded once it succeeds. |
| `charge.dispute.created` | A bell row for the admins only; nothing is changed automatically. |

### Money safety

- Idempotent twice: `stripe_events.event_id` (primary key) skips a processed event, and the payment's `client_request_id` is a uuid derived from the Checkout Session id (unique), a refund's from the Refund id. A replayed, duplicated or out-of-order event never records money twice.
- The signature is checked on the raw request bytes (`stripe-signature`, the webhook signing secret); a failure is 400 and nothing is stored. The saved key's mode is the server's (§4). A sandbox event on a live server is test money: recorded as `mode_mismatch` and closed. A live event on a server not in live mode (`FEATURE_STRIPE` back to `test`) is real money and never closed: 503, Stripe retries for up to 3 days, and the admins get a bell. With no key saved the webhook answers 503 too, before anything is stored.
- **Currencies** (2026-11-15, after a QAR link failed with «تعذّر الحفظ»): a link takes every catalog currency (SAR, AED, QAR, KWD, OMR, USD; `PAYMENT_LINK_CURRENCIES` = `CURRENCY_ISOS`, migration 20261115000100 holds the same list in `payment_links_currency_check`). Amounts are stored with 2 decimals everywhere; Stripe counts KWD and OMR in thousandths, so Checkout, the webhook (payments, refunds, disputes) and the course-stop card refunds convert with `toStripeAmount` / `fromStripeAmount` (12.5 KWD ↔ 12500, always ending in 0 as Stripe requires). Any other currency is refused on the quote and before the package is written (400 `currency_not_supported`).
- **A currency the account cannot charge** (2026-11-29, AB-1092: a 9 OMR link failed at checkout with «Stripe accounts in US do not support omr»): the Stripe country spec of the account's own country (`supported_payment_currencies`, read through the gate by `StripeCurrencies`, kept a day; fallback set `{OMR}` when it cannot be read) decides. A card link whose package price is in an unsupported currency is quoted, stored and charged in SAR at fixed pegs (1 OMR = 2.6008 USD, 1 KWD = 3.2531 USD, 1 USD = 3.75 SAR, whole riyals: 8 OMR → 78 SAR; `chargeQuote`). The package row is SAR, `price_source.converted_from` keeps the original quote, the quote answer says `converted_from` and both link sheets show the SAR price with one note. A create that still sends the original currency (a sheet opened before) is converted at the same pegs. Bank-transfer packages keep their own currency.
- Two racing clicks on the payment page: one session wins (compare-and-set on the link), the other is expired at once.
- A payment Stripe took that the platform refuses (e.g. a cancelled package), or whose link / package no longer exists, is not retried: the admins get a bell row to settle it by hand. A refund of a payment not recorded yet is retried for an hour, then alerted the same way.
- The webhook is **not** behind the switch «خدمة الدفع الإلكتروني» (only behind `FEATURE_STRIPE`): a session opened before the admin turned Stripe off is still recorded, as are its refunds.

## 2. The gate (the owner's hard rule)

| Layer | Off unless |
|---|---|
| API | env `FEATURE_STRIPE=test` or `live` (§4; set in `deploy/staging/docker-compose.yml`, the production stack, docs/09; remove the line and redeploy to switch it off). Without it `StripeTestModule` is empty: no controller, the webhook route not mounted, every Stripe URL 404. With it, the Stripe group of «التكاملات» is listed on any web build (`GET /settings/integrations`; without it the group is not there at all) and `GET /stripe/feature` exists, and **every other route except the signed webhook is still 404** until an admin turns on «خدمة الدفع الإلكتروني» (integration key `STRIPE_ENABLED`, default off); a signed-out call to a sales route answers 401 first. `GET /stripe/feature` says `{ stripe: true }` only when the switch is on **and** both keys are saved, so the apps show no online-payment button before Stripe can work. |
| Web | Pay-link / online-payment buttons: build flag `VITE_FEATURE_STRIPE=1` **and** `GET /stripe/feature` → `{ stripe: true }`; with the flag off no Stripe request is made and no button renders (`/pay/<token>` is a not-found page). The Stripe group of «التكاملات» (`/admin/settings/integrations`: the keys, the cap, «خدمة الدفع الإلكتروني») needs no build flag: any web build shows it whenever the API runs with `FEATURE_STRIPE` (owner 2026-11-01). The production web build sets the flag (`deploy-staging.yml`, §4). |
| Mobile | Go live (§4): the normal APK (EAS profile `preview`) and its OTA (`mobile.yml`) are built with `EXPO_PUBLIC_FEATURE_STRIPE=1`, still gated by `GET /stripe/feature`; `development` / `production` are not. Before that, the EAS profile `stripe-test` only: a separate app (`…stripetest` package, «Ayat – Stripe test», update channel `stripe-test`) built with `EXPO_PUBLIC_FEATURE_STRIPE=1`; it has every normal feature plus «دفع إلكتروني» inside «اشتراك جديد» / «جدّد الاشتراك», «روابط الدفع» under «المزيد», and the admin's «الإعدادات» → the switch «خدمة الدفع الإلكتروني» (the same integration key, saved with the same audited `PUT /settings/integrations`; it names the keys still missing, which are entered on the web). No FCM push in it (no google-services.json; registration fails soft). The constant is inlined at bundle time, so a build without it has the Stripe UI as dead code; `app-config.stripe.test.ts` pins which profiles set it. The app has no Stripe SDK: it only shares the platform link. |
| Keys | Integration keys (owner 2026-11-01: «add stripe to integrations»), one mechanism with every other service: `STRIPE_API_KEY` and `STRIPE_WEBHOOK_SECRET` in Vault (`integration:STRIPE_*`), `STRIPE_ENABLED` and `STRIPE_MAX_DISCOUNT_PCT` in `integration_config`; env is the fallback. Entered in «التكاملات» › «الدفع الإلكتروني (Stripe)», write-only, never in the repo, logs, audit rows (names and set / cleared only) or responses. The key rule is in §4 (a live key only with `FEATURE_STRIPE=live`). |

Data: migration `20261028000941_stripe_payment_links.sql` (`payment_links`, `stripe_events`, `stripe_settings`, the Vault functions, payment method `card`). Migration `20261101000997_stripe_integrations.sql` adds the two secrets to `integration_secret_key_ok` and copies, inside the database, the old `stripe:api_key` / `stripe:webhook_secret` into `integration:STRIPE_*` (create only when absent) and `stripe_settings.stripe_enabled` / `max_discount_pct` into `STRIPE_ENABLED` / `STRIPE_MAX_DISCOUNT_PCT` (on conflict do nothing). The old secrets, the `stripe_secret_*` functions and the two `stripe_settings` columns are no longer read and stay until a later cleanup migration. RLS on all three tables (links: admins all, a salesperson reads her own; nobody signed in inserts one, since a link without a package can become payable (§6) and every link is made by the API (migration 20261230000300); events: API only; settings: admins read).

## 3. Owner setup (sandbox)

1. In Stripe, create a **sandbox** (never the live account).
2. In the sandbox: Developers → API keys → **Create restricted key** with only: *Checkout Sessions* **Write**, *Events* **Read**, *Charges* **Read**, *Refunds* **Read** (everything else None). Copy the `rk_test_…` key.
3. The server needs `FEATURE_STRIPE=test` (under `live` a sandbox key is refused). Build the test app: GitHub → Actions → **mobile** → Run workflow on `develop`, `action` = `build-android-apk`, `profile` = `stripe-test`; install the APK (beside the normal app) and sign in as an admin.
4. In the sandbox: Developers → Webhooks → **Add endpoint** with `https://<API host>/webhooks/stripe` and the six events above; copy its signing secret `whsec_…`.
5. On the web: «الإعدادات» → «التكاملات» → «الدفع الإلكتروني (Stripe)»: save the restricted key and the webhook secret (each with «حفظ القيمة»), optionally a maximum discount, and set «خدمة الدفع الإلكتروني» to «مفعّلة» («حفظ التكاملات»). The test app's «الإعدادات» has the same switch, under the same name, and says which key is still missing.
6. OTA updates for the test app: the same workflow with `action` = `ota-update`, `profile` = `stripe-test` (channel `stripe-test` only, bundled with `EXPO_PUBLIC_FEATURE_STRIPE=1` and `APP_VARIANT=stripetest`). Push notifications: the test app is built without `google-services.json`, so it gets no FCM push (registration fails soft); to add push later, add the `…stripetest` Android app to Firebase and give the variant its file back.
7. Try it: create a link for a test student, open it, pay with Stripe's test card `4242 4242 4242 4242`; the package turns active and the commission row appears. Refund it in the Stripe Dashboard: a refund payment appears.

## 4. Go live (owner 2026-11-01)

Owner, 2026-11-01: «i want to go live with strip payments now».

| Topic | Rule |
|---|---|
| Server env `FEATURE_STRIPE` | `test`: the module mounts, sandbox keys only. `live`: live keys only (a sandbox key would record test-card payments on real students and credit commissions). Unset or anything else: no module, no Stripe key listed in «التكاملات». Production (`deploy/staging/docker-compose.yml`, api.ayatalbayan.com) runs `live`; delete the line and redeploy to switch Stripe off. |
| Key rule | `stripeApiKey` (@ab/shared) takes `rk_` / `sk_` + `test_` / `live_`; anything else (a publishable `pk_` key, junk) is `stripe_live_key_refused`, and the web form refuses it before sending. `stripeKeyLive` says whether a key is live. The API's `stripeServerKey` takes only a key of the server's mode (live only with `FEATURE_STRIPE=live`, sandbox only without): 400 `stripe_live_key_refused` at `PUT /settings/integrations/secrets/STRIPE_API_KEY`, dropped from the overlay when saved by hand in Vault (a warning naming the key), a boot failure in env. |
| Event ↔ key mode | `POST /webhooks/stripe` dispatches an event only when `event.livemode` matches the saved key's mode, which is the server's. A sandbox event on a live server: `stripe_events.result` = `mode_mismatch`, nothing recorded, 200 (closed). A live event on a `test` server: 503 and left open (Stripe retries up to 3 days), a bell to the admins (`stripe_mode_mismatch:<event>`). No key saved: 503 before anything is stored. |
| Pay pages | «صفحة دفع تجريبية» shows only while the saved key is a sandbox one (the API's pages, and `sandbox` in `GET /pay/<token>` JSON for the web PayPage). Under `live`, the Android «العودة إلى التطبيق» intent names the normal app (`com.ayatalbayan.admin`); under `test` the Stripe test app. |
| Buttons | The production web build sets `VITE_FEATURE_STRIPE=1` (`deploy-staging.yml`); the normal APK (eas.json `preview`) and its OTA (`mobile.yml`) set `EXPO_PUBLIC_FEATURE_STRIPE=1`. All still wait for `GET /stripe/feature`. An `EXPO_PUBLIC_*` value in eas.json is bundled JS, so the OTA guard does not count it as native (`native-changes.mjs`). |

Owner steps, in the **live** Stripe account:

1. Developers → API keys → **Create restricted key** with only *Checkout Sessions* **Write** and *Refunds* **Read** (everything else None). Copy the `rk_live_…` key.
2. Developers → Webhooks → **Add endpoint** `https://api.ayatalbayan.com/webhooks/stripe` with the six events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `charge.refunded`, `refund.updated`, `charge.dispute.created`. Copy the live endpoint's signing secret `whsec_…` (a sandbox endpoint's secret fails every live signature).
3. «الإعدادات» → «التكاملات» → «الدفع الإلكتروني (Stripe)»: save the live key and the live webhook secret, then set «خدمة الدفع الإلكتروني» to «مفعّلة». Nothing takes real money before this.

Before the deploy: the VPS `.env` must hold no sandbox `STRIPE_API_KEY` (under `live` it fails the boot). The sandbox key saved in Vault is dropped with a warning, so Stripe stays off until the live key is saved. Disable the sandbox webhook endpoint that points at api.ayatalbayan.com. Links sent with the sandbox key get a new live session at «ادفع الآن». A rollback to `test` loses no live event: they wait (503) until `live` is back.

## 5. Go-live checklist

The first two items are done (§4); the others are still open.

- [x] Owner decision to offer card payments in production (2026-11-01), and a live Stripe account (KYC, bank account, SAR/USD settlement, fees).
- [x] A production flag design: `FEATURE_STRIPE=live` (§4), the live-key refusal kept under `test`.
- [ ] Checkout locale / branding, payment methods chosen in the Dashboard, receipts e-mail.
- [ ] Legal: terms, refund policy, privacy notice for card payments.
- [ ] Reconciliation: Stripe payouts vs platform payments, fees as expenses, the dispute workflow.
- [ ] Expired links: a job closing them and cancelling their unpaid packages (today an expired link only reads as expired).
- [ ] A default discount cap: with `STRIPE_MAX_DISCOUNT_PCT` empty and a FIXED commission, a tiny agreed amount still earns the full fixed commission (set the cap on staging; staging must use its own database).
- [ ] e2e journey against the Stripe CLI / a mock, and monitoring of webhook failures.
- [x] WhatsApp template for sending a link outside the 24-hour window: `academy_package_renewal_link_v1`, for the renewal of a finished package only (§6).

## 6. The renewal link that goes by itself when a package finishes (R-SUB-04)

When the last lesson of a package is used, the family gets one message with a payment link for the same package. If Meta holds that message back (131049), the family gets «انتهت حلقات الباقة» without a link, and the link goes as the answer when it next writes. If nothing arrives, or a person should look first, the student's assistant is told. **Off by default**: the switch is the notification rule `package_renewal` («رابط الدفع عند انتهاء الباقة»), asked at every step; docs/09 has the order of switching it on and the way back.

Code: `apps/api/src/modules/finance/stripe/renewals/` (`plan` decides, `store` reads and keeps, `run` and the job `package-renewals` carry out, `send` writes, `pay` builds the package, `preview` is the list an admin reads). It is mounted with the Stripe module, so without `FEATURE_STRIPE` there is no job and no route.

**One row per finished package.** `package_renewals` (migration `20261230000300`, service role only) is keyed by the FINISHED package. `note_finished_packages(on)` notes every package that reached 0 left, at most every 5 minutes: `waiting` while the rule is on, `closed` / `off` while it is off, so a family is never written to about a package that finished before the switch. The first run after the switch notes once more as off. With the rule on, a package whose last lesson is more than 3 days old is `closed` / `before_start` too: it reached 0 only now because an old outcome was recorded or corrected. Everything finished before the migration is `closed` / `before_start`. Free, trial and cancelled packages are never noted; the admin's task of a free one stays.

**The link has no package.** `payment_links.subscription_id` is null until the family presses «ادفع الآن»: an unanswered link is no debt, closes no task and changes no screen. The press builds the package at the link's price, from today in Riyadh, with the link's own `client_request_id` (`uuidFor('renewal:' + finished package)`), so two presses, the job and a retry all find the same one. Every later press asks again whether the renewal is still wanted. A link found under that id which asks for another amount, currency, size or student is never sent: it ends, and the assistant is told `price`. Opening the page alone writes nothing.

### Times and modes

- The first message leaves 2 hours after the package was found finished. The link and the fallback leave only 09:00–20:30 in the guardian's zone and expire unsent at 21:00. An answer leaves at any hour within an hour of the family's own message, later only 09:00–20:30, and expires after an hour.
- The job runs every minute, in the worker only. Rules that cannot be read: nothing is noted, closed or sent. Rule OFF: waiting rows close as `off`, our queued messages are withdrawn (`failed` / `stale`), nothing is sent. Rule ON with sending, automatic messages or the online payment stopped: rows wait, and after 48 hours the assistant is told. Links already out are followed in every mode.

### What happens to a waiting row (the first line that holds)

| Situation | Step |
|---|---|
| A lesson came back | The row goes; the package may finish again. |
| A later package is paid in full; the student left; a renewal message since the last lesson already names this child | Closed, nobody is told. |
| On a pause, also one planned from a later day | Told `paused`, closed. |
| A renewal message went to the family and names none of its children | Told `maybe_written`, closed. |
| The next package is unpaid; money is owed on the finished one; a photo or PDF came from 3 days before the last lesson to 2 days after it and no payment was recorded later; the family asked to stop; since the last lesson it wrote that it has paid (and no payment was recorded later) or that it does not want to renew | Told `unpaid_package` / `owes` / `sent_file` / `opted_out` / `says_paid` / `said_no`, closed. |
| 48 hours, whatever the cause | Told `lesson_open` (a lesson has no outcome for this child) or `not_ready`, closed. |
| Not time yet, a lesson of the last 30 days without an outcome for this child (on a lesson of two families the report of the other family's child says nothing about this one), payments off, a template not usable, sending stopped | Waits. |
| Ready | Today's price is asked. The same lessons, length and price (for Oman the same rials) → the link for 7 days and its message. Any other price, or a package that is no longer sold → told `price`, closed: the assistant picks the amount in the link sheet of §1. |

### What happens once there is a link

In every state, first: paid → `paid`, and told `paid_twice` when another later package holds money too; a payment under way → waits; the own package paid in part another way → link ended, told `part_paid`; the own package or the link cancelled by a person → link ended, closed without a word; any other later package → link ended, `renewed`; paused or left → link ended.

| State | Situation | Step |
|---|---|---|
| Sent | Still in the queue | What would have kept it back (the table above) still does: link ended, message withdrawn, the same reason told. |
| | Delivered, marked as sent by hand, or a person sent the link's address in the chat | Waits for the payment. |
| | No delivery after 48 hours, or a failure other than 131049 | Told `not_delivered`; the link stays payable. |
| | An hour after the link's end, unpaid | Link ended, told `unpaid`, closed. |
| Held back (131049) | By day | `package_finished` is queued, once. |
| | The family writes a text | The link goes there as a plain text and lasts 7 days from then. Nothing may leave for an hour → told `not_ready`. |
| | It asks to stop, sends a photo or PDF, says it has paid, says no | Link ended, told `opted_out` / `sent_file` / `says_paid` / `said_no`, closed. |
| | It sends a voice note | Told `sent_voice`; the row stays. |
| | The office wrote something else to the family meanwhile; a lesson came back | Link ended, closed; told `in_talk` if nothing was told yet, or `came_back`. |
| | The fallback failed; 48 hours of silence; 14 days of silence | Told `not_delivered`; told `no_answer`; link ended, closed as `silent`. |

**Ending a link** (`LinkCancel.close`): the Stripe page is closed first, then the link, then its unpaid package, attached or not. `busy` (a payment under way, or Stripe cannot be asked) changes nothing and the next run tries again. A package with lessons already used or booked stays, and so does one that a person sent a new link for; the assistant is told `unpaid_package`.

**Told** is a bell row and a push (`payment_due`, no sum of money in it) to the assistant who owns the student, once per package and reason; it opens the family's chat. The reasons are `paymentLinks.auto.why.*`.

**The office may always step in.** The assistant who may renew the student sees the link in «روابط الدفع» and can cancel it, although an admin stands as its maker. The package «ادفع الآن» made is offered for a bank transfer: once the transfer is recorded, the link closes within a minute, so the family never pays twice. While a payment of the link is on its way it is not offered.

**Teachers** never see the renewal message or any text with a payment address (docs/71 part 2).

**Messages and templates.** Three keys, `renewal_link:` / `package_finished:` / `renewal_reply:` + the finished package's id, written by nobody (`created_by` null). Templates `academy_package_renewal_link_v1` (student, lessons, price with currency, full `/pay/<token>` address) and `package_finished` (student), both on the notifications line: that number must stay on «رقم القالب», because the chat number does not hold them. A template is used only while it is approved, has exactly these blanks and no button waits for a value. A failed renewal message is not retried by hand (409 `stale`) and asks nobody to send it himself; an alarm about the line, the payment method or the token still does.

**The list before the switch.** `GET /admin/package-renewals/preview` (`notifications.manage`, read only) shows at most 50 packages that finished in the last 30 days and how many there are, the last and the new price, what the platform would have done and the text, through the same code as the job. It holds prices, so a teacher gets 403 whatever rights the role was given. On the website the switch opens this list; while something is missing (`payments_off`, `link_template`, `finished_template`, `messages_off`), or until the admin ticks that the reminder in use today is stopped, it cannot be switched on. The phone can only switch it off.

Known limits: a refusal the CRM itself never reports brings no fallback, only `not_delivered` after 48 hours. There is one message per child, also for brothers and sisters, and each names its child. Test students are treated like everybody else, so one of them can be watched first. The e2e stack has no Stripe module: the flow is proven by the HTTP and SQL tests.
