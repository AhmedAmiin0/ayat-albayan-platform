# 71 · Reusable Meta settings, teacher chat modes, student join, versioned prices

Owner requests of 2026-12-16, with his answers. Each part is one branch and one PR into `develop`.
CLAUDE.md binds every part (file and function size, params, zod, few ifs, TDD, imports, comments,
i18n in clear Modern Standard Arabic, no suppressions, Angular commits, owner git identity).

Already done on 12-16: #1543 (teacher WhatsApp names our classroom first and the teacher's Google
Meet link second, in the approved templates) and #1542 (retry refusals, Kapso 402 = payment hold).

## Part 0 · Teacher template v4 (Meet + report buttons) — branch `feat/teacher-lesson-v4`

Owner 12-16 chose «Meet + Report buttons». WhatsApp allows two link buttons, so:

- `teacher_lesson_v4`: buttons «Google Meet» (`https://api.ayatalbayan.com/meet/{{1}}`, a signed
  token like `/join`, answered by a 302 to the lesson's stored link, or the invalid-link page) and
  «تقرير الحلقة» (as in v3). Our classroom link goes in the body text, only on a platform lesson.
- Used for the same-day reminder and the new-student alert once its status is `approved` on the
  sending line; until then v3 stays. The CRM line maps it by `crm_name` like v3.
- After merge an admin submits it to Meta from the templates page; nothing is sent before approval.

## Migration stamps (merge in ascending order)

- Part 1: `20261217000100` – `20261217000199`
- Part 2: `20261217000200` – `20261217000299`
- Part 3: `20261217000300` – `20261217000399` (none expected)
- Part 4: `20261217000600` – `20261217000699`

## Part 1 · Reusable Meta (Facebook) settings for numbers — branch `feat/wa-meta-apps`

Why: every number needs the same Meta app id, app secret, API version and system-user token typed
again. The owner wants them saved once, in their own table, and picked per number.

- New table `wa_meta_apps`: `id`, `label` (1–60 chars), `business_id`, `app_id`, `api_version`
  (`vNN.N`), `enabled`, timestamps, `updated_by`. RLS: admin only. Zod-checked ids like `wa_numbers`.
- Secrets in Vault, never returned by any API, the same way as `numbers.secrets.ts` (migration
  20261023000621): RPCs `wa_meta_app_secret_set/clear` for `app_secret`, `verify_token`,
  `access_token`. Responses carry only `has_<name>` booleans.
- `wa_numbers.meta_app_id` (nullable FK, `on delete restrict`). A linked number reads app id, app
  secret, verify token, API version and token from its app; a token saved on the number itself
  still wins over the app's (a number in another business). `waba_id` and `phone_number_id` stay
  per number.
- «Check» on an app: Graph `debug_token` → token type, `expires_at` (0 = never), scopes; plus the
  status of each linked number. Show «لا تنتهي» or the expiry date in the viewer's tz.
- Expiry warning: a daily job (dedup key per app and threshold) puts a bell notice to admins at
  14, 3 and 1 days before `expires_at` for every token the platform stores (apps, numbers,
  integration `WA_ACCESS_TOKEN`). The CRM keeps its own token (crm.ayatalbayan.com); it is out of
  scope here.
- Admin web: a «إعدادات فيسبوك» tab beside the numbers (list, add, edit, check), and a picker on
  the number form. Admin phone: the same list, add/edit and the picker (mobile parity).
- Sends today read the legacy single setting (`settings.comms_source = legacy`). This part changes
  the numbers module only; turning module mode on stays the owner's switch.

## Part 2 · Teacher ↔ student chat modes — branch `feat/teacher-chat-modes`

App chat is live on prod (12-16: `family_chat_enabled` and `teacher_student_messages_enabled` on,
all 37 active students have a channel). Keep it working; add the WhatsApp mode.

- Setting `teacher_student_chat_mode`: `z.enum(['app', 'whatsapp'])`, default `app`, admin group,
  public. Setting `teacher_chat_number_id`: a `wa_numbers` id or null (owner: «sends from whatever
  I choose»). The picker lists enabled numbers; in legacy comms the number's `purpose` line sends.
- The mode decides the teacher's tab: `app` → «رسائل الطلاب» (in-app channel), `whatsapp` → the
  WhatsApp chats (`TeacherThreadsService` scope: families of the teacher's subscribed students).
  Old phone bundles read `teacher_chats_enabled` / `teacher_student_messages_enabled`: saving the
  mode writes both (whatsapp → chats on, messages off; app → the reverse) in the same request.
- The teacher never sees a phone number, enforced on the server:
  - teacher responses key a thread by an opaque `thread_ref` (HMAC of the E.164 phone with a
    server secret from env/Vault), never `phone_e164`, wamids or contact numbers;
  - teacher routes use the ref (`/teacher/chats/:ref` on web, `teacher/chats/[ref]` on the phone);
  - phone search is off for teachers; a contact name that is only digits is shown masked;
  - a number typed into a text reads `•••`: message texts, captions, quotes, template values and
    what stands behind their buttons, file names and search snippets, notes, bell rows and push
    texts, cancel and move texts, the family's note of a review. One rule,
    `apps/api/src/common/rules/phone-mask`: seven digits or more in a text, eight or more in a
    link. In doubt it is hidden. The stored text never changes: the family gets a message as the
    teacher wrote it, staff read everything whole.
    The answer to a text she has just sent repeats it as she typed it, because installed apps know
    their own send by that text. A correction or an edit of hers that carries `•••` over a text
    with a number is refused (400 `number_hidden`), as the family would read the dots;
  - what stays and what is hidden: a run of digits is read as a whole, with up to six signs, the
    blanks around them and new lines between two digits, and only then cut, where a part is
    harmless by itself. A chat link (wa.me, api.whatsapp.com, t.me/+) that ends inside a number is
    read together with the text behind it. These stay:
    - days, alone, in a list or a range, with hours, pages, marks or a count beside them:
      «16/12/2026 18/12/2026», «16-12 - 20-12», «16-12-26 5 م»; also typed as «16\12\2026»,
      «16 / 12 / 2026» or «16_12_2026», and behind the number of a lesson, «8 (27/12/2026)»; hours
      with a dot, «10.30 - 11.30», behind a year too, «2026 10.30», and behind a full day with a
      dash, «16/12/2026 17-00»;
    - marks out of 5, 15, 25, 100 or whole tens up to 60, and percents: «98.75/100», «100% 95%»;
    - verses, and ranges that touch or are at most ten long: «2/255 3/18», «1-20 21-40»; a counted
      list, up or down, «30 29 28 27», and one that only goes up from below ten to 31 at most,
      «2 - 5 - 9 - 12 - 16»;
    - the lines of a homework: a range with a dash that ends at 604 at most, beside a mark or a
      percent, «582-604 9/10», beside a day with a slash, «27/12: 142-150», behind the number of its
      line, «1- 582-584», and before «×5»; a day beside its mark, «27/12 95/100»; a page before its
      mark, «582 10/10»;
    - round prices, one amount with two decimals, and a product that is right: «100 200 300»,
      «12500.00», «250 × 4 = 1000»;
    - a count under any of these or under one range when its word is a unit: «78-114», then
      «10 صفحات» on the next line;
    - the names a phone, a computer or WhatsApp gives a file, «Recording_20261216.m4a»,
      «… at 10.30.45_1a2b3c4d.jpg», «IMG_20261216_103045(1).jpg»;
    - the ids of Zoom, Teams, Google Docs, Google Maps, the App Store, wordwall, liveworksheets and
      private Telegram channels in links on their own site;
  - known limits, each held by a test in `phone-mask/tests/spared-runs.test.ts`:
    - harmless but hidden: pages in no order («95 90 85 70»), long ranges that do not touch
      («582-604», then «1-20»), a range in brackets behind a number («30 (582-604)»), a day with a
      dash or pages of two digits each beside a day («27-12 142-150», «27/12 25-45»), numbers of
      lines from 10 («10- 582-584»), a range and a count with a dash or a row of signs between
      («102-120 - (30 دقيقة)»), «23 آية» under one range (آية is a name too), «16/12/26 5»
      without «م» or «ص», two school years («2025-2026»), sums («100 + 200 = 300»), two prices of
      four digits that are not both whole fifties, a sum of a million, a day in one piece outside a
      file name. Each is also the way somebody cuts a number, so sparing it would show some;
    - a number that passes: one whose cuts write such a list («22.45 10.30», «16-12 20-11»,
      «98 99 100») or such a line of a homework («9) 117-396», «05/16 286-442»), one cut into round
      groups (about one Omani number in 3,000, written 4-4), one whose last digits stand before a
      unit («12-34», then «567 صفحة»), one cut by commas, stars, colons, middle dots, four blanks in
      a row or seven signs, and one of up to six digits;
  - what is hidden is not searchable either: both message searches read a teacher's rows after the
    mask, and a chat or review filter with a digit in it finds nothing (the reviews list says so);
  - the staff inbox never names the colleague who holds a chat: `assignee` is she or null, `held`
    says that a colleague has it, `viewers` is empty, and a note of hers may mention the office
    only, as she reads no other mention than her own and the office's. An admin's preview as
    teacher reads the same, and her own preview as another role stays masked;
  - a bell row or a push of hers carries what her apps open (ids, instants, the ref of a chat) and
    no phone, nor does the list give an old one. What concerns a family's owner goes to an owner
    who is sales or admin today. The kinds that name a family's money (`push-readers.ts` in
    `packages/shared`) are neither sent to her nor listed or counted in her bell;
  - why a report's PDF failed is the office's to read (`pdf_error` is null for her); her own report
    texts stay as she wrote them, since a saved draft would store the mask;
  - a teacher reads no price and no payment address: the renewal template and any message whose text
    holds `/pay/<token>` (also a link staff sent by hand) is not in her list, page, delta, sync,
    searches or quotes, nor the last line of the gated inbox (docs/77); she can neither react to it
    nor forward it: 404 (`visibleToTeacher`, `apps/api/src/common/rules/teacher-money.ts`).
    Her sync key is `teacher:r3`, so phones drop rows they stored before. Staff read everything;
  - Realtime for teachers carries ids only (rule 20); check RLS on `messages` for the teacher role;
  - a contract test fails if any teacher-facing response contains an E.164-looking string.
- Sends: from the chosen number. Outside the 24 h window the text enters the existing
  `AWAITING_REPLY` hold and the reopen template goes out (#1542), never a 409. Families see the
  academy number, not the teacher's. Routing stays as today: one family thread shared with sales.
- Admin phone app: «الأدوار والصلاحيات» (list roles, edit grants, restore defaults) on the existing
  roles API, plus the mode switch and the number picker in settings.

## Part 3 · Student opens the lesson from a link — branch `feat/family-web-join`

Owner: «keep Google links to the student for now» and «the student logs in via OTP on the website
if he doesn't have the app, then opens the meeting».

- WhatsApp reminders to families stay unchanged (Google Meet link).
- Family web: `/join/$lessonId` sends a signed-out visitor to `/login?redirect=/lesson/$lessonId`
  (the WhatsApp code login that exists), then the lesson page shows «ادخل الحلقة».
- API: a family endpoint returns the lesson's join target for a caller who is that lesson's
  guardian or student: the stored link (Google Meet) today, our classroom when the lesson is a
  platform lesson and `family_meetings_in_app` is on. Open from 15 min before start to the end,
  decided on the server (`server_now`, rule 22); outside it a clear message.
- Popups are blocked after a redirect: show one large button, never auto-open.
- Opening the family app when installed needs Android App Links (native + Play build): not here.

## Part 4 · Versioned prices and cached price PDFs — branch `feat/price-lists`

Prices live in code today (`packages/money/src/pricing/catalog.ts`). Owner: «save the plans and
prices… a change creates a new pricing… old users stay on old prices, new users get new prices»;
«old students keep old pricing until I change their plan»; «plans reflect on the website».

- Table `price_lists`: `id`, `version` (int, unique, increasing), `data` (jsonb, the whole price
  table, parsed by one zod schema in `@ab/money`), `published_at`, `created_by`, `note`. Never
  updated or deleted (trigger). The newest published row is current. Seed v1 with today's numbers
  exactly; a test pins the seed to `catalog.ts`.
- `@ab/money` stays pure (rule 23): price functions take the price table as input. `catalog.ts`
  becomes the v1 data and the type; grep every importer (api, staff-web, staff-mobile, shared).
- `students.price_list_id`: the student's pinned version. Backfill: every student with a paid
  subscription → v1. A student's first subscription pins the current version. Quotes, renewals and
  the subscribe forms read the pinned version; new leads and the site read the current one.
- «تغيير الخطة» on the student (admin, audited) moves a student to another version.
- `subscriptions.price_list_id` records the version used; stored `price` and `price_source` stay
  the money truth for old rows.
- Admin web «الأسعار»: view versions, «نسخة جديدة» = copy current, edit, publish. Admin phone: view
  and publish.
- Price-list PDF cache: key = hash of (price list id, currency/country, FX date for USD lists,
  contact settings, template version). Stored once; the chat send copies the cached object to its
  `out/{actor}/{request}/price-list.pdf` path. A new version (or FX day, or contact change) is a
  new key, so old files are never served; a cleanup job removes keys older than 30 days.
- Publishing emits a domain event (outbox, ids only); the API's in-memory price cache and clients
  invalidate from it.
- Public contract for the website: `GET /public/pricing` (no auth, throttled) → zod schema
  `publicPricingSchema` in `packages/shared/src/finance/pricing/public-pricing.schemas.ts`, the SAR
  base table in the exact shape of the site's `data/pricing.ts` (the site keeps its own country
  divisors):
  `{ version: int, published_at: ISO, tiers: [{ id: 'starter'|'standard'|'premium'|'bulk',
  sessions: int, popular?: true, featured?: true, base: { '30': n, '45': n, '60': n } }],
  weekly: { sessions: int, minutes: int, base: n }, monthly: { sessions: int, daysPerWeek: int,
  base: { '30': n, '45': n, '60': n } } }`.
  `Cache-Control: public, max-age=60, s-maxage=60, stale-while-revalidate=600`, `ETag` = version.

## Part 4b · Website reads the current prices — repo `AhmedAmiin0/ayatalbayan`, branch `feat/live-pricing`

- `apps/landing-page`: a server function fetches `${PLATFORM_API_ORIGIN}/public/pricing`
  (`https://api.ayatalbayan.com`), validates it with a copy of the Part 4 zod contract (above)
  plus a fixture test,
  and keeps the last good answer. Only when no answer was ever received does it use the bundled
  `data/pricing.ts`. Calculator, plan grid and checkout read it.
- The owner has local, uncommitted edits in `app/i18n/content.ts` and `routeTree.gen.ts`: work from
  `origin/master`, touch those files as little as possible, open a PR only, never deploy.

## Part 5 · Tests and chat/call speed — after Part 2 merges

- Every part: failing test first; unit next to code; e2e for the changed journeys; mutation tests
  for money and price-version logic.
- Measure first, with numbers in the PR: chat send → visible on the other side (API timing,
  Realtime), thread list and delta queries (EXPLAIN in CI), LiveKit room join time. Fix the top
  three.
