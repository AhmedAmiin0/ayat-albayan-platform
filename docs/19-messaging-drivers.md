# 19 — Messaging drivers: Meta direct, Kapso or the academy CRM, per line

Owner request 2026-10-17: «a notification/messaging engine: one driver using a third party like Kapso, the other using Meta native APIs».

## What it is (and is not)

There is **one** messaging engine: the outbox and its queue, the send gate and kill switch, the `WA_ALLOWED_RECIPIENTS` allow-list, dedupe keys, the template registry and the webhook parser are shared and unchanged (docs/12 §3, §13). What is new is a **driver per WhatsApp line**: the thing that actually talks HTTP to WhatsApp.

| Driver | How it reaches WhatsApp | Credential |
| --- | --- | --- |
| `meta` (default) | Meta's Cloud API directly (`WA_API_BASE`, `WA_API_VERSION`) | the line's System User token (`Authorization: Bearer …`) |
| `kapso` | Kapso's **Meta proxy** (`KAPSO_API_BASE`, `KAPSO_API_VERSION`, default `v24.0`), which mirrors the Cloud API paths and bodies | the Kapso project key (`X-API-Key: …`, never a bearer) |

- **Per line.** `WA_PROVIDER` picks the notifications line's driver, `WA_CHAT_PROVIDER` the chat line's. Both default to `meta`, so nothing changes until an admin switches a line in «التكاملات» (/admin/settings → «مزوّد الإرسال»).
- **The same ids.** A kapso line uses the same `WA_PHONE_NUMBER_ID` / `WA_WABA_ID` (chat: `WA_CHAT_*`) as under meta. It needs no Meta token and no `WA_API_BASE`.
- **No automatic failover.** Switching is manual. A send whose answer was lost (timeout) may already have gone out; retrying it through the other driver could deliver it twice, so the engine never does that.
- **Half-configured = off, loudly.** A line switched to kapso without `KAPSO_API_BASE`, `KAPSO_API_KEY` or its ids refuses every call (its rows stay `queued`, nothing fails). «افحص الخطوط» shows each line's driver and NAMES the missing keys (never values; a meta chat line names `WA_API_BASE` too when it is unset), a chat phone id equal to the notifications one as its own flag (`duplicate_chat_phone`), and for a kapso line a note that inbound arrives via `/webhooks/kapso` instead of Meta's subscribed-app verdict; the API logs the same names once at boot. The send gate requires the notifications line to be configured under its own driver.
- **Mobile:** no integrations screen in the Expo app; the per-line driver switch is on «نظرة عامة» (see «Mobile» in the crm section).

## Where Kapso differs from Meta (all handled in `apps/api/src/modules/messaging/whatsapp/drivers/kapso/kapso.ts`)

| Topic | Meta | Kapso |
| --- | --- | --- |
| Auth header | `Authorization: Bearer <token>` | `X-API-Key: <project key>` |
| Send / mark read | `POST /{phone_number_id}/messages` | same path and body; `messages[0].id` is the wamid |
| Template list paging | follow `paging.cursors.after` while `paging.next` is present | no `paging.next`: follow `after` while it is set **and** the page is full (100); same 20-page cap |
| Create a template | `POST /{waba_id}/message_templates` | same |
| Edit a rejected template | `POST /{template_id}` | `POST /{waba_id}/message_templates?hsm_id=<template_id>` (there is no `/{template_id}`) |
| Outbound media (docs/21 D2) | `POST /{phone_number_id}/messages` with `{ type: 'image' \| 'document', [type]: { link, caption?, filename? } }`, the link a 7-day signed `wa-media/out/…` URL | same path and body (by link; only a voice note is uploaded) |
| Voice note recorded in the app (2026-11-14) | `POST /{phone_number_id}/media` multipart (`messaging_product=whatsapp`, `type=audio/ogg` bare, file `voice.ogg` as `audio/ogg`) → `id`, then `{ type: 'audio', audio: { id, voice: true } }` | same path, body and `X-API-Key` (by uploaded id, never by link: see «Voice notes» below) |
| Inbound media | `GET /{media_id}` → `url`, downloaded with the bearer | `GET /{media_id}?phone_number_id=<line>` → `download_url` (token inside, ~4 min), downloaded with **no credential at all**; Kapso's `url` (Meta's lookaside) is never used |
| Sample uploads (Resumable Upload API) | `/{app_id}/uploads` with `WA_APP_ID` | none: `canUploadSamples()` is false, so submitting a document-header template (`report_ready`) answers 409 `needs_meta_driver` («حوِّل مزوّد الإرسال إلى Meta مباشرة»), not `needs_app_id` |
| Errors | `{error:{message,type,code,error_subcode}}` | same shape (same `WaError` mapping) |
| A refused credential | Meta code 190 / 10 / 200 only: the line's queue is held 15 min, uncounted (a Meta HTTP 401 without one of those codes is an ordinary error: retried, then failed; inbound media answers 410 `media_expired`) | a 401 / 403 without a Meta code of its own on a request that carried the key is tagged `credential: 'kapso'` (`graph.ts` `byDriver`): the queue is held the same way and the line paused, rows read `error_code = 'kapso_auth'` («رفض Kapso مفتاح المشروع — حدِّث KAPSO_API_KEY في «التكاملات»»), never Meta's Business Manager advice; inbound media and template submit answer 502 `kapso_auth`, and «افحص الخطوط» shows the same words. The credential-free `download_url` is never tagged, so its 401 / 403 is an expired link: 410 `media_expired`. One rule decides (shared `isWaAuthFailure`): Meta's code or the tag, never a bare HTTP status. |

### Voice notes from the app (2026-11-14)

The app records AAC m4a; the API transcodes it to ogg/opus (`voice-ogg.ts`: mono, 48 kHz, 24 kbps,
voip, **no metadata, no chapters, bitexact**) and stores `voice.ogg` plus a copy of the recording,
`voice.m4a`, in the request's `out/` folder. Sent by link, every note failed with 131053: Kapso
re-uploaded it as `audio/ogg; codecs=opus` and Meta read it as `application/octet-stream` (the
Android MP4 tags had been copied into OpusTags). Now a line whose driver uploads media
(`driver-caps.ts` `mediaUpload`: meta, kapso) uploads the ogg with the bare type and sends it by
media id (`sender/voice/voice-dispatch.ts`). A refused upload, or a send Meta refused outright (4xx,
not `uncertain`), sends `voice.m4a` once instead, by link as plain audio, and the row's
`media_mime` / `media_name` record it (`audio/mp4`, `voice.m4a`). A timeout never falls back (it may
have been delivered). crm and evolution lines send by link as before; images and PDFs always go by
link. A 131053 that arrives later on the status webhook still shows «لم تُرسل» with its reason. The
web chat records no voice notes.

## Webhook

- **`POST /webhooks/kapso`** (public, raw body). Kapso forwards Meta's **raw** payload (webhook kind `meta`), so the existing parser and the phone_number_id line routing apply unchanged.
- Authenticated by **`KAPSO_WEBHOOK_SECRET` only**: `X-Webhook-Signature` = lowercase hex HMAC-SHA256 of the raw body, or `X-Hub-Signature-256` = `sha256=` + that hex. Constant-time compare. No secret set = every POST is 401. A 401 logs (debug level, like the silent Meta route) only which signature header NAMES were present.
- The Meta route `POST /webhooks/whatsapp` keeps verifying only `WA_APP_SECRET` / `WA_CHAT_APP_SECRET`; neither route ever accepts the other's secret.
- Like the Meta route it is never written to the activity log (`SKIPPED_ROUTES`), so refused or high-volume deliveries cannot flood it.
- «افحص الخطوط» on a kapso line says inbound arrives via the Kapso webhook (neutral) instead of comparing the WABA's subscribed apps with a Meta app id; with `KAPSO_WEBHOOK_SECRET` unset it says every Kapso delivery is refused (act). It reports only whether the secret is set, never its value.
- WhatsApp voice calls (docs/28): the same route also reads changes whose field is `calls` (subscribe the webhook to `calls`); they move `wa_calls` rows and never become messages or ticks.
- Answered within 5 s (`RESPONSE_BUDGET_MS`); Kapso times out at 10 s, retries 3 times within ~50 s and pauses a webhook that fails ≥ 85 % of the time, so a webhook item that fails answers 500 for a retry like the Meta route.
- **A webhook gap never loses a message** (incident 2026-10-30: the chat number's Kapso webhook vanished at ~08:49 UTC and no family message arrived until it was recreated). Two read-only catch-up jobs list Kapso's message history every 10 minutes for each enabled Kapso chat number: `external-catch-up` (outbound: staff replies from Kapso's inbox) and `inbound-catch-up` (`webhook/external/inbound/`: the families' messages). The inbound one reads `direction=inbound` since the newest inbound row of the number (always the last 24 h, never more than 7 days; the first run after a deploy reads the whole 7 days), at most 20 pages of 100, and hands every wamid we do not hold to `InboundService.handle`, the webhook's own path (row, line and number, lead or guardian, auto-assign, quick reply, media id, reaction, unread, thread summary). Idempotent by wamid (unique `wa_message_id`): a webhook delivery racing it stores one row. A Kapso error stops that number's run only.
- **Back-filled messages do not push.** A message more than 15 minutes old when the catch-up stores it (`LATE_MS`) is stored and counted unread (badges, thread summary) but fires no new-message / new-lead push; a fresh one pushes like a webhook message. One that staff already answered from Kapso's inbox is stamped read (as an outbound echo does). Late messages mean the webhook is not delivering: the admins get ONE alert per chat number per UTC day (bell + push, kind `new_message`, «لا تصل رسائل العائلات من Kapso مباشرة»: check the webhook in Kapso). The logs carry counts and the number id's last 4 characters only.
- **Edits, deletes, reactions and other non-messages (owner 2026-10-30, migration `20261030000992`).** The WhatsApp Business app's actions reach us as echoes (`smb_message_echoes`) and history items, and families edit and delete too. One mapper (`echoPayload` / `chatMarkerOf`, `packages/shared/src/messaging/markers/`) serves the webhook echo, both catch-ups and the inbound path. An `edit`, `revoke` or `reaction` is a hidden marker row (`interactive_payload = {type, marker: true, target, text | reaction}`, idempotent by wamid, never a bubble, never unread, never the chats-list preview). The database applies it to the message it names on the same phone (`message_markers_apply`, an insert trigger): now, or when that message arrives (up to 7 days later). An edit replaces the text (`edited_at`, «تم التعديل»; the newest edit wins whatever the arrival order). A revoke sets `deleted_at` (the row and body stay for audit; the API withholds text, file and payload: «تم حذف هذه الرسالة»). A reaction sets `our_reaction` (echo) or `their_reaction` (family). Files from the app keep their file (no «[image]» caption; the mime falls back to Kapso's `media_data` or WhatsApp's default). Kapso's `errors` item (the click-to-WhatsApp ad's automatic welcome, origin `history_sync`) shows the ad's own welcome text when the item carries `referral.welcome_message.text`, else «رسالة الترحيب من الإعلان». An outbound `unsupported` shows «رسالة غير مدعومة». Rows stored before this: `tools/scripts/chat-markers/chat-markers-backfill.mjs` (export → `--dry-run` → reviewed SQL; the operator runs it).

## Free text after the 24 h window (owner 2026-10-31)

Owner: «try to send a request to the chat on message if last conversation was older than 24 hour», then «dont use templates just reopen the conversation with kapso on submit if the last message was older 24h».

- **Kapso chat line only.** When no window is open and the chat line runs on kapso (legacy `WA_CHAT_PROVIDER`, or the default chat number in module mode), `POST /threads/:phone/text` no longer answers 409: `textLine` (`inbox/send/text-line.ts`) queues the text from the chat line (module mode stamps its default number). meta and crm chat lines, and a number that never wrote (no thread), keep the 409 `session_closed`. Since 2026-11-01 every staff send is tried the same way (below); reactions keep `sendLine` and its 409, with no Kapso call; teacher mode is held like staff since docs/71 Part 2 («Teacher chat modes» below).
- **Kapso's record first.** Before the enqueue, `KapsoReopener` (the same one as «إعادة فتح المحادثة») lists the phone's Kapso conversations on that phone_number_id (`GET /platform/v1/whatsapp/conversations?phone_number=…&phone_number_id=…`, `X-API-Key`), takes the newest and PATCHes `{ whatsapp_conversation: { status: 'active' } }` only when that newest one is `ended` (already active: no PATCH, so a second reopen never wakes an older thread). Bounded to 5 s and never thrown: a failure is logged with the phone's last 4 digits only, and the text is still queued.
- **Meta's rule still applies.** The PATCH changes Kapso's own inbox record only; it does not open WhatsApp's 24 h window. WhatsApp decides: a refused text fails at once with 131047 («مضى أكثر من 24 ساعة على آخر رسالة منه»), which is final (no retry, no «حاول مرة أخرى»). The row shows its failed text only: no template action under it (web bubble, mobile FailedSheet).
- **The gates are unchanged:** `messaging_enabled`, `WA_ALLOWED_RECIPIENTS`, the rate limits and the dedup key (`admin:<phone>:<request id>` / `sales:<id>:<phone>:<request id>`).
- **Composers.** `ThreadView.try_after_window` (true while the chat line is on kapso) lets staff (admin and sales; never teacher mode) type after the window, under the note «آخر رسالة منذ أكثر من 24 ساعة: سنعيد فتح المحادثة عند الإرسال» (`inbox.tryAfterWindow`). No template nudge: the note names no template, the web template toggle is not highlighted and the mobile pill's template icon is plain (`quietTemplate`).

**Every staff send follows the text rule (owner 2026-11-01).** Owner: «also dont check do the same as the messages for the 24 h validation call kapso».

- **Server.** One helper, `chatLine` (`inbox/send/text-line.ts`): `textLine` for staff and teachers (a teacher's from `teacher_chat_number_id` when it can send: `pinnedLine`, «Teacher chat modes» below). It picks the line of a text, a reply («رد»), a forward (text or file), a file or receipt (`ThreadFileSender`: the upload URL picks the line without the Kapso call, the send reopens), a sticker (`StickersService` then `ForwardFiles.send`) and a GIF (`GifService`). Each still queues one row through the same `Outbox` and dedup key; WhatsApp's 131047 fails that row at once, as for a text. Reactions, templates, automatic notifications (reminders, report PDFs, invitations) and the notifications line keep their own rules.
- **Payment links.** «إرسال في المحادثة» (web `CreatedLink`, mobile `LinkCreated`) puts the link's message into the chat's box, which sends it as any text: after the window too on a Kapso chat line, its refusal (131047) on its own bubble. There is no separate 24 h check and no «send a template first» note: only where no text can go at all (a meta or crm chat line after the window, or teacher mode) is the button off, with the composer's own `inbox.sessionClosed` note.
- **Clients.** One predicate, `staffMaySend` (`@ab/client-core`), read by the web `useMaySend` / `useTriesAfterWindow` and the mobile `sendState` / `chatMaySend`: the composer (paperclip, saved replies, «رد» strip), «عرض سعر», the forward picker's hint, «رد» on a bubble and the payment link all use it.

## The 24 h window: hold → reopen → release, and «أرسل عبر واتساب» (owner 2026-11-06)

Owner: «I don't want to have this limitation of 24h» → «go build it» (the official path).

**The rule.** Every Cloud API send on our chat number (Kapso) needs an open 24 h window for free text: the family's last message on the chat line must be under 24 h old. Meta: messages sent from the WhatsApp Business app are not subject to the customer service window and do not create, extend or affect Cloud API windows or pricing. Our chat number runs in **coexistence**: the same number is also in the WhatsApp Business app on a phone.

**Only a send reopens (owner 2026-11-07, option 1).** Opening, scrolling, prefetching or reading a closed chat sends nothing: the reopen template is queued only by step 2 below, after a staff member pressed send (text, file, voice, quote, forward), and is audited as `thread_reopen_template` under that staff member (`ReopenAudit`). `POST /threads/:phone/reopen` (the old «إعادة فتح المحادثة» on open) stays for app builds that call it until their OTA update arrives, but only answers `window_open` / `on_send` and never queues a template or calls Kapso. Teacher mode keeps 409 `session_closed` after the window (unchanged).

**Hold → reopen → release (the platform).** `apps/api/src/modules/messaging/whatsapp/sender/window/`.

1. A staff text after the window is never sent as free text. It is **held**: `status = queued`, `error_code = awaiting_reply` («بانتظار رد العائلة»), up to 7 days (`HOLD_DAYS`).
2. One **reopen template** (`chat_reopen_template`, an approved chat-line starter with no variables; dedup key `reopen:<E.164>:<Riyadh day>[:<try>]`) asks the family to reply, at most one live per phone per 24 h (`ReopenRequest`). It leaves from the number the chat was on: the line of its newest inbound (`lastLine`, built on `onLastLine`; the calls number never counts; the same instant or nothing known: chat). From the notifications number only when that number's own account lists the template APPROVED under the name and language the drivers send (`crmTemplateName` / `crmTemplateLanguage`), read from its template list (`LineTemplates`: `getTemplates()`, the CRM's stored list on the crm driver, never its slow re-sync; Meta's on meta / kapso; one read per line per 10 min, read-only); an off line, a driver without a list, a failed read, a teacher's text, or a teacher's held text still waiting: the chat number as before (`ReopenLine`, `sender/window/reopen-line/`). The row is stamped `line = notifications` (module mode: plus that line's default `number_id`) and the sender sends a stamped reopen from its stamp (`lineOf`, `routeOf`), so its payment and token holds are the notifications line's. A staff-picked reopen (`POST /threads/:phone/template`, `reopen: true`, unchanged for clients) takes the same answer through `ReopenPick.stamp`.
3. When the family writes on **either** messaging number after the hold began (and within the last 24 h, so the window is still open), the held text is **released** (`WindowRelease`, one compare-and-set on `awaiting_reply`) and sent through the normal sender and its gates, from the number they answered on (both: the newer; the same instant: chat). A notifications answer restamps the row `line = notifications` (module mode: that line's default number). A teacher's held text is released only by a chat answer (its pinned number).
4. Failures carry their reason: `reopen_unavailable` (no usable template), `reopen_failed` (it failed or expired unsent), `reopen_tries_used` (today's tries are used), `hold_expired` (7 days without a reply), and `window_closed` / 131047 / 470 for a row WhatsApp refused outside the window.

**«أرسل عبر واتساب» (staff send it from the app; confirmed by its echo).** On a staff **text** bubble that is held (`awaiting_reply`) or failed for one of the window reasons above (`canSendViaWhatsApp`, `packages/shared/src/messaging/message-actions/whatsapp-send.ts`), web and mobile show «لم تُرسل لانقضاء 24 ساعة على آخر رسالة من الأسرة. أرسلها الآن كما هي دون تعديل من واتساب للأعمال على رقم الأكاديمية.» and the action «أرسل عبر واتساب» (in the bubble's status lines and in its menu: the web ⋯ menu, the mobile «!» sheet). Admin mode only (the `messages.manage` permission of the endpoint); teacher mode unchanged. Files and templates have no button (v1: text rows only), and only rows of the **chat** line (or never routed: `line` null) have it: the academy number is the only one in the WhatsApp Business app, so no echo ever comes back for the notifications, crm or calls numbers (`canSendViaWhatsApp` and `appSendable` both check the line).

1. **Tap = a pending window, never «sent».** The client calls `POST /messages/:id/app-send` (`messages.manage`, the id parsed with zod; `AppSend`, `apps/api/src/modules/messaging/whatsapp/messages/app-send/`). Only a staff (`created_by`) **text** row on the chat line that is held (`awaiting_reply`) or failed for a window reason (including `app_send_unconfirmed`, below), never a file, a template, a job row or another number, is taken: `messages.app_send_until = now + 10 min` (`APP_SEND_MS`, migration `20261106000600_app_send_pending.sql`), compare-and-set on the status and error_code it was read with. Nothing else on the row moves. A second tap («افتح واتساب مجددًا») extends the window (idempotent). Anything else is 409 `not_app_send` with the row's `status` / `error_code`; the clients word it from them («تُرسل الآن من المنصة» only for a row the sender claimed, «أُرسلت من قبل» for a sent row, otherwise «لم يعد ممكنًا…»).
2. **Then open WhatsApp** with the family's chat and the text filled in (`whatsappSendUrl` / `sendViaWhatsApp({ start, open })`, `@ab/client-core`; the phone as digits only, E.164 without the +; the text URL-encoded, Arabic, line breaks and emoji included):
   - web: a tab opened inside the click (no opener) goes to `https://web.whatsapp.com/send?phone=<digits>&text=<text>` (WhatsApp Web, never the Windows app); a refused tap closes it;
   - mobile: `Linking.openURL('https://wa.me/<digits>?text=<text>')`; Android asks which app opens it, so staff pick WhatsApp Business (the academy number).
3. **Once tapped, the platform never sends the row by itself** (review 2026-11-06: staff may edit the prefilled text, Android may open personal WhatsApp, the phone may send late, so «no echo» never proves «not sent»). The sender's read and its claim (`NOT_APP_SENT` = `app_send_until is null`, `sender.due.ts`, compare-and-set in `SenderRepo.claim`) and the release of held texts (`WindowRepo.waiting`: a family reply never releases it) skip any row with `app_send_until` set, during the window and after it. While the window is open the bubble shows «جارٍ الإرسال من واتساب…», the hint to send it unchanged from WhatsApp Business on the academy number, «افتح واتساب مجددًا» and **«أرسلتها»** (`POST /messages/:id/sent-manually`: `sent_manually`, stopped for good; a later echo still attaches to it for the ticks). There is no «تراجع».
4. **No echo: «هل أرسلتها من واتساب؟».** Until `app_send_until + APP_SEND_GRACE_MS` (15 min) the bubble stays «جارٍ الإرسال من واتساب…» with «أرسلتها». When that passes with no attach, `AppSendExpiry` (`sender/window/manual-send/`, at the start of every sender pass, before the release; if it fails nothing is released that pass) first tries to **adopt** the app's message if it was stored as its own row (8: an echo stored while the tap was being written); otherwise it moves the row in one compare-and-set (outbound, no wamid, queued or failed, not claimed, not already unconfirmed) to `failed` / **`app_send_unconfirmed`**, keeping `app_send_until` so a late echo of the same text still attaches. The bubble (web line, mobile line and «!» sheet) asks «هل أرسلتها من واتساب؟» with only **«نعم، أرسلتها»** (sent-manually) and «أرسل عبر واتساب» again (a new window on the failed row; the tap first adopts an app message already stored, 8). **A row the platform handed to WhatsApp is never put back to automatic sending** (review 2026-11-06: a «لا» on a stale screen could clear the window while another staff member was sending it from the app, and it skipped the tap's adopt, so the text went twice): `MessagesService.retry` answers 409 `not_retryable` with its status for `app_send_unconfirmed`, and `MessagesRepo.requeue` never requeues that code (compare-and-set). The plain «أعد المحاولة» is not offered for this code (`RETRY_POINTLESS`); every other failure's retry is unchanged.
5. **Confirm by echo, on every external path.** When `ExternalStore` stores ANY external outbound plain text for a phone (the app's `smb_message_echoes` echo, `ExternalStatus.adopt` of an unknown wamid, `ExternalCatchUpJob`), it first tries to **attach** it (`ManualEcho`, `webhook/external/manual-echo/`): a row of that phone, staff-written, same line / number (an unknown one does not block), `wa_message_id` null, `app_send_until` from 15 min before to 25 min after the message (`appSendSpan`: a window open, or passed within the 15 min the platform still waits), the same text after folding whitespace, earliest window first. The attach is one compare-and-set (`wa_message_id is null`, a window still set, status queued / failed / sent_manually, not claimed by the sender): the external wamid, the status from the event, else the status Kapso stored for the message, else `sent` (`delivered` / `read` fill the earlier steps; a failed one never attaches), `sent_manually_at = now`, the window and every hold field cleared. No new row. A wamid already on a row is never overwritten (a row WhatsApp took and then failed keeps its own: the app's message is then stored as its own row). Idempotent on the wamid (re-checked first; the unique index refuses a second row); two different texts, phones or numbers never merge. Anything that does not attach is stored as before.
6. **Its ticks.** From then on the row is a plain sent row with the app's wamid: WhatsApp's statuses move it to `delivered` / `read` (only rows with a wamid move; `webhook/status/webhook.status.ts` unchanged).
7. **No reopen template after it.** On an attach (or an adopt, below), if no other text of that phone still depends on the reopen (a text, `template_key` null, held `awaiting_reply` or claimed `sending`; a queued template or a text due anyway never counts), that phone's reopen template rows that are still **queued and not claimed** are failed with `reopen_not_needed` in one compare-and-set (`ReopenCancel.afterAttach`, `sender/window/manual-send/`), and restored if a text was queued meanwhile. A template the sender already claimed (`sending`), sent or failed is never touched. The same cancel closes a race in the hold: when `WindowHold` queued a reopen for a row whose hold compare-and-set then missed (the row moved meanwhile), that one reopen (by its dedup key) is failed too unless a text of the family is still queued (`ReopenCancel.dropLost`).

8. **Sent from the app before the tap.** The echo was stored as its own external row. `AppSendAdopt` (`sender/window/manual-send/`, run by `AppSend.start` and by the sweep) looks for an external outbound plain text of the same phone (`created_by` and `dedup_key` null, never tried, a wamid, sent / delivered / read) stored in the last 30 min (`TWIN_MS`) and never before the held row was written (an earlier identical message is never taken; the SQL checks it too), with the same folded text and the same line / number; if found, `app_send_adopt` (migration `20261106000601_app_send_adopt.sql`, one transaction, compare-and-set on both rows) deletes it and moves its wamid, status and times onto the held row (hold and window cleared): one bubble. `ReopenCancel` runs as on an attach and the tap answers 409 `not_app_send` with `status: sent` («أُرسلت من قبل»). The composer notes after the window (`inbox.tryAfterWindow` / `tryAfterWindowWait`) point at the «أرسل عبر واتساب» button on the message.

**Orderings (no message lost or sent twice).** Tap then echo: attached. Echo before the tap: adopted by the tap (8). Edited text, personal WhatsApp or a very late send: no attach, the row is never sent by the platform; it becomes `app_send_unconfirmed` and staff answer (yes: sent-manually; or send it again from the app, which adopts a stored app message first). A late echo after that still attaches while it is within 25 min of the window (`appSendSpan`); later still it is stored as its own row and staff's «نعم» stops the platform. Two staff: a second tap extends the window; «أرسلتها» / «نعم» by one makes the other's taps answer 409 «sent»; no answer puts the row back to sending, so a stale screen can never re-send what the other sent from the app. An echo attaches to the queued / failed row before any identical row already marked «نعم» (`appSendMatches`). Status (adopt) or catch-up before the echo: whichever stores first attaches; the other finds the wamid (known). Never while the platform's own send to that phone is unrecorded (`inFlight` is checked before the attach: its status may be that very send; the catch-up retries). Family reply during the window or after it: nothing is released while `app_send_until` is set (the release's and the hold failure's writes are compare-and-set on `app_send_until is null`, so a tap racing them keeps the row held), and nothing clears it but an attach or «نعم». The adopt (8) moves replies to and forwards of the external row onto the held row and keeps the contact's reaction before it deletes the external row. A row WhatsApp accepted and then refused (131047 by status) keeps its wamid, which the attach never overwrites: it gets no «أرسل عبر واتساب» (`canSendViaWhatsApp`, `appSendable`).

**«أرسِل الآن داخل قالب»: a template that carries your text (owner 2026-11-14).** When the window is closed and staff have typed a draft, the closed-window bar offers a second action beside «إعادة فتح المحادثة». It opens the reopen picker with `academy_message` preselected and its {{1}} («نص الرسالة», a multi-line box with a live character count) filled with the draft; the draft is cleared, never also held, and the sent template is the phone's reopen row (the reopen picker's path), so no automatic welcome template follows it.

- **The template.** `academy_message` (`ar`, chat line's WABA): «السلام عليكم ورحمة الله وبركاته 🌿 / رسالة من أكاديمية آيات البيان: / {{1}} / يسعدنا ردّكم…», footer «أكاديمية آيات البيان». It is one of `RESTRICTED_TEMPLATE_DEFAULTS`, so the chat line's import flags it for sales, assistants and teachers (migration `20261114000200_academy_message_allowed.sql` flags a row already imported). The action shows only when it is approved on that line and allowed for the user.
- **Its import.** Not on a schedule: the chat line's templates are imported once after each API boot (every deploy), when a line is saved, and on the admin's «مزامنة». Once Meta approves it, press «مزامنة» (or wait for the next deploy).
- **Its cost.** Billed by Meta as a template in its category: utility if Meta keeps it there, marketing if Meta moves it (a higher rate, and marketing templates can be capped per user). The family's reply then opens the free 24 h window as usual.
- **Meta's limits.** A body parameter may hold no newline or tab and no more than 4 spaces in a row (error 132018), and the filled body is at most 1024 characters (`TEMPLATE_LIMITS.body`). One shared helper (`packages/shared/src/messaging/templates/free-text/free-text.ts`) normalises at send on web and mobile: line breaks become « · », tabs a space, runs of spaces one; the text is cut so the body fits, and the preview shows the result. The API refuses anything else with 400 `param_not_normalised` or `body_too_long`.

**Owner steps (coexistence).**

- Keep the academy number in the **WhatsApp Business app** on its primary phone, and keep that phone **active**: open the app at least about every **14 days**, or the linked devices sign out.
- Link each staff phone as a **companion device** of the academy number (WhatsApp Business → Linked devices → Link a device; at most **4** linked devices). A companion stays linked while it is used at least about every **30 days**.
- On a computer, use **WhatsApp Web** (web.whatsapp.com) linked the same way. **WhatsApp for Windows is not supported** with coexistence: do not use it for the academy number.
- Messages sent from the app have **no 24 h window and cost nothing** on the Cloud API; they come back to the platform as echoes and show in the chat.

## Teacher chat modes (docs/71 Part 2)

- **Mode.** `teacher_student_chat_mode` (`app` | `whatsapp`) and `teacher_chat_number_id` are written
  only by `PUT /admin/teacher-chat` (`modules/messaging/numbers/teacher-chat`), which also writes
  `teacher_chats_enabled` / `teacher_student_messages_enabled` for old phone bundles in the same
  settings write, audited as `teacher_chat`. 409 `thread_ref_secret_missing` (WhatsApp without the
  secret), `number_not_found` (no row, or the calls number), `number_disabled`.
- **Thread refs.** A teacher never receives a phone: `TeacherRefInterceptor`
  (`inbox/teacher-threads/refs`) runs on every `/threads…` route for role `teacher`. It answers 503
  `thread_ref_secret_missing` without `TEACHER_THREAD_REF_SECRET`; turns the `:phone` ref (and each
  forward target) into the scope phone before the pipes (a raw phone, junk or a ref outside the scope
  is 403 `not_your_thread`; an out-of-scope forward target ref is skipped per target as before); and
  masks the answer: every E.164 value becomes its ref (`t_` + base64url HMAC-SHA256), wamids,
  `reply_to_wa_id`, `wa_message_id` and `click_to_chat` become null, a phone-only name is «•••».
  Staff sending a ref get 400 `invalid_phone`. A digit search finds nothing for a teacher.
- **Sends.** A teacher's text, file, sticker, GIF and forward leave from `teacher_chat_number_id`
  when it can send (module comms: that number and its purpose line; legacy comms: its purpose
  line); after the window they are held behind the reopen template (`awaiting_reply`) like a staff
  text. No chosen number, or one that cannot send: the usual pick, held the same way.
- **Database.** Migration `20261217000200_teacher_chat_ref.sql`: teachers no longer read
  `public.messages`, `teacher_thread_reads` or `my_thread_phones()` directly.

## Keys

| Key | Kind | Group in «التكاملات» |
| --- | --- | --- |
| `WA_PROVIDER` | plain, `meta` \| `kapso` (select), default `meta` | خط إشعارات واتساب |
| `WA_CHAT_PROVIDER` | plain, `meta` \| `kapso` (select), default `meta` | خط محادثات واتساب |
| `KAPSO_API_BASE` | plain URL, **no default** (`https://api.kapso.ai/meta/whatsapp` in production; never hardcoded in the API) | Kapso |
| `KAPSO_API_VERSION` | plain, default `v24.0` | Kapso |
| `KAPSO_API_KEY` | secret (Vault) | Kapso |
| `KAPSO_WEBHOOK_SECRET` | secret (Vault) | Kapso |

Migration `20261017000450_kapso_secret_keys.sql` adds the two secrets to `integration_secret_key_ok` (the full list from migration 380 plus these two). Ship it with the `deploy-staging` `migrate` input ticked; it is expand-only.

## Going live on Kapso (owner steps)

1. In Kapso: create (or open) the project that holds the academy's number, and copy its **project API key**.
2. In «التكاملات» → Kapso: `KAPSO_API_BASE` = `https://api.kapso.ai/meta/whatsapp`, keep `KAPSO_API_VERSION` = `v24.0`, save the **API key** as a secret.
3. In Kapso: create a webhook of kind **`meta`** pointing at `<API origin>/webhooks/kapso` (staging: `https://api.ayatalbayan.com/webhooks/kapso`); copy its signing secret into «التكاملات» → `KAPSO_WEBHOOK_SECRET`.
4. Switch «مزوّد الإرسال» of the line to **Kapso**, save, then press «افحص الخطوط»: the line must show «Kapso» with nothing missing.
5. Send one test reply to a number in `WA_ALLOWED_RECIPIENTS` before removing the guard.
6. To go back: switch the line to «Meta مباشرة». Nothing else changes.

**Kapso sandbox limits:** no templates (only session messages inside the 24 h window) and one registered recipient. Use it only with `WA_ALLOWED_RECIPIENTS` set to that recipient.

## Local and e2e

`tools/wa-stub` serves the same Graph routes under `/kapso/{version}/…`: it requires `X-API-Key` and refuses any bearer, records the credential kind of every request (`GET /__stub/requests`), requires `phone_number_id` on `GET /{media_id}` and answers a `download_url` that only works without credentials, edits templates via `?hsm_id=`, and `POST /__stub/kapso/inbound` forwards a Kapso-signed raw Meta inbound to `/webhooks/kapso`. `e2e/tests/messaging/kapso-driver.spec.ts` switches the notifications line to kapso in the database, checks an inbound and a reply end to end and a bad signature, and always switches back to meta.

## crm driver (owner 2026-10-25: «add one driver for the crm», «deal with the crm as api»)

A third driver, `crm`: a line sends through the academy's self-hosted WA CRM (open-source wacrm, deployed at
commit `98b5bd2`) via its **public REST API**, not a Meta proxy. Meant for the notifications line (its Meta
token is dead; the CRM already holds a working connection to the academy's main number and the approved
booking / reminder templates). Either line may select it; both on crm = one CRM account twice, so the chat
line stays off (`duplicate_chat_phone`, boot log `WA_CHAT_PROVIDER (crm, same as WA_PROVIDER)`). Default stays `meta`.

| Topic | crm |
| --- | --- |
| Base / auth | `WACRM_API_BASE` (`https://<crm-host>/api/v1`, no default) · `Authorization: Bearer <WACRM_API_KEY>` (account-scoped key, scope `messages:send`) |
| Ids | none of ours: `CrmLineEnv {provider:'crm', base, apiKey}`. Line facts, the lines check and parity show null phone / WABA / app ids; `WA_PHONE_NUMBER_ID` (if set) and `WA_APP_SECRET` stay on the Meta webhook route, so whatever Meta still delivers for that number is stored, never dropped |
| Template send | `POST /messages {to:"+E164", type:"template", template:{name: crmTemplateName, language: crmTemplateLanguage, params:{body[], headerMediaUrl?, buttonParams?}}}` built by `crm-body.ts` from the SAME values the meta driver sends (`wa-components.ts` `bodyValues` / `documentHeader` / `buttonValues`): body {{n}}, a document header as the 7-day signed Storage URL, URL-button suffixes and quick-reply payloads by button index. The CRM resolves the template from **its own synced list** by name + language. The name is the template's `crm_name` (admin, «القوالب»), else the old script's name (`CRM_DEFAULT_NAMES`), else `meta_name`; the language `crm_language`, else `language` («Mapping to the old script» below) |
| Text / files | `type:"text"` (reply-to dropped: the CRM wants its own uuid) · `type:"document"\|"image"` with `media_url`, `filename`, caption as `text` |
| wamid | `data.whatsapp_message_id` (a 2xx without it = `uncertain`) |
| markRead | no-op (the CRM owns the conversation) |
| Template list / submit | through the CRM's `/templates` (docs/39, «Templates through the CRM» below): status only, nothing imported, never marked missing by the sync; a document header, a row the CRM knows by another name, or a rejected row with a `meta_id` is 409 `crm_managed`; a CRM without `/templates` (404) answers `crm_managed` and touches no row; a number's sync (module mode) still `crm_managed` |
| Samples / inbound media | `WaError {unsupported:'crm'}`: inbound media 409 `crm_no_media`; `canUploadSamples()` false |
| 401 / 403, 400 `whatsapp_not_configured`, 502 `meta_error` where Meta refused the CRM's own token («Authentication Error», «access token», #0 / #10 / #190 / #200: `crm-meta-auth.ts`) | `credential: 'crm'` (the key, or the CRM's own WhatsApp connection, is down: the line, not the message; incident 2026-12-16, every notification failed one by one until the token was renewed in the CRM): the queue is held 15 min, uncounted, line paused, one push a day; rows read `crm_auth` («رفض نظام CRM مفتاح الواجهة…»). A 403 naming a scope («missing the 'templates:read' scope») also keeps it as `missingScope`: «مزامنة» / «إرسال إلى ميتا» read `crm_scope_missing` with that scope (docs/39) |
| 429 | queued until `Retry-After` (default 1 min, max 1 h), uncounted, `crm_rate_limited` (120 req/min per key); the line pauses for the rest of the pass, **no** «token refused» push |
| any other 502 `meta_error`, 500 `template_malformed`, any other 4xx, a 3xx | failed at once with `crm_<code>` and the CRM's message (nothing was sent). Redirects are never followed (`redirect: 'manual'`); a body that is not the CRM's envelope is kept as `http_<status>` only |
| 500 `internal`, other 5xx, a timeout (15 s, `DEFAULT_TIMEOUT_MS`, kept), a connection lost after the request left | `uncertain` (the CRM may have reached Meta before failing its own insert, or sent it after our abort: incident 2026-11-15). **No idempotency key: never resent automatically.** Staff read «لم يتأكد الإرسال بعد»; the CRM's status webhook (or the 5-minute sweep) confirms it with the read scopes `conversations:read`, `messages:read`, `contacts:read` («Confirming an uncertain send» below) |

The `WA_ALLOWED_RECIPIENTS` allow-list and `messaging_enabled` gate are unchanged and run before any client.
One factory (`client-factory.ts` `whatsappClient`) builds every line's and number's client. Module mode: a
`wa_numbers` row with `provider = 'crm'` (migration 640 widens the check) sends with `WACRM_API_BASE` /
`WACRM_API_KEY`, like a kapso number with Kapso's project key; its `phone_number_id` only names it. A crm
number's template approval is `message_templates.status` (the hand-set one): routing ignores any
`message_template_numbers` row it kept from its meta days, and a meta number's sync never writes to a crm
number on the same `waba_id`.

**Template status on a crm line.** The queue gate (teacher-alert.plan.ts, confirmations) and the send gate
(sender.queries.ts) read `message_templates.status` from our db. Since docs/39 a crm line's «مزامنة» reads it
from the CRM (below); the hand-set marks stay as the fallback for a CRM that cannot say (no `/templates`, a key
without `templates:read`, a row the CRM lists under no name of ours). On «القوالب» a template whose line is on
crm shows «عبر نظام CRM» beside its chip (missing reads «غير متاح في نظام CRM») and two buttons: «علِّمه معتمدًا في نظام CRM» (`approved`, after a second «تأكيد الاعتماد»: messages go out with
it at once) / «علِّمه غير متاح» (`missing`) → `PUT /messaging/templates/:key/crm-status`
(templates.manage, audited `template_crm_status_set`; 409 `not_crm_line` on any other line). The next
«مزامنة» overwrites a hand-set status only when the CRM lists that template. Moving a template to a crm line resets it to not_submitted as
any move does; set it by hand afterwards. **Switching a line to crm keeps every status from the last Meta
sync**: an `approved` row starts going to the CRM as soon as `WA_PROVIDER` is saved (the
`WA_ALLOWED_RECIPIENTS` guard covers steps 4–6 below), so review every row of that line (step 5).
**Exception, `teacher_new_student` (owner 2026-11-02):** on a crm line its queue gate and send gate also accept the CRM template it goes as (`teacher_lesson_v2` approved, by key or meta_name), besides its own hand-set status (`CRM_GATED_KEYS` + `gateApprovedKeys` in `crm-names.ts`, read by `template-gate.repo.ts` and module-mode routing); a meta / kapso line keeps its own status only.

**«تحقق من القالب» (owner 2026-10-31).** Hand-set statuses go stale: a teacher reminder failed with Meta #132001
while our row said approved. The CRM does not gate sends on its own template list (wacrm's `resolveTemplateRow`
sends even without a local row), so #132001 means the WABA the CRM sends from lacks that name + language. When a
crm send fails with the CRM's `502 meta_error` carrying #132001 («Template name does not exist in the
translation»), `templates/check/template-missing.ts` (called by the worker after it records the failure) sets that
row `missing`: compare-and-set from `approved`, only while the row's line is the line it went from, the CRM's words
in `last_error`, audited `template_marked_missing` (actor null), never thrown into the worker. Only when the name
the CRM was asked for (`WaError.info.template`, set by the crm client) is the key's own `crmTemplateName`: a row
that went by a fallback (`crmRowName`: a `_meet` reminder or a new-student alert without its `crm` values, by
`meta_name`) fails alone and the key stays approved, or every later row of it would stop. The sender stops
reading its rows (`due()` reads approved templates only). «القوالب» lists the number's missing templates under
«تحقق من القالب» in the crm number's block, with how to fix one; once the CRM holds it, «علِّمه معتمدًا» again.
Meta and Kapso lines are not touched by this: their sync reads the WABA's own list.

**Creating a template («قالب جديد», owner 2026-10-31).** `POST /messaging/templates` (templates.manage +
`TemplateManagerGuard`; 400 on a bad body, 409 `invalid_template` / `template_exists`; audited `template_created`;
no Meta call): key = the Meta name (`[a-z0-9_]`), line, category utility / marketing, language, an optional fixed
text header (kept in `display.header`, sent by the submit as a TEXT header) and footer, the body with {{1}}…{{9}},
each variable's name (one the composers label and prefill, or `var_n`) and its review sample (`samples`, migration
`20261031000994_template_samples.sql`, expand-only), up to three buttons (one URL with an optional `{{1}}` suffix;
quick replies that confirm / ask to reschedule / stop). The row is `not_submitted`. On every line the web opens the
existing «إرسال إلى ميتا» confirm next: the same submit, then the same line sync. On a crm line the submit goes
through the CRM (docs/39, below). Not built: editing or deleting a row, authentication
templates, a variable in the header, a media header on a new row, admin template screens on mobile.

**Templates through the CRM (docs/39, built 2026-11-06 / 11-07).** The CRM overlay adds
`GET /api/v1/templates` (scope `templates:read`; `?sync=1` pulls from Meta first, one template at a time, so
that read waits 60 s; `getTemplates('stored')` skips it) and `POST /api/v1/templates`
(scope `templates:write`; the dashboard's TemplatePayload). `crm.client.ts` maps `getTemplates` /
`submitTemplate` onto them (`drivers/crm/crm-templates.ts`); a CRM without them (404) still answers
`crm_managed` and touches no row.

- **«مزامنة» on the crm number** (`POST /messaging/templates/health {line}`, `syncLine` → `crmSyncPatch`): each
  of that line's rows is found by `crmTemplateName` / `crmTemplateLanguage` (crm_name, else the old script's
  default, else meta_name: a row such as renewal_due whose meta_name is the CRM name is found by it) and takes
  the CRM's status (APPROVED → approved, PENDING → pending, REJECTED → rejected with Meta's reason, …),
  quality and, for its OWN name only, Meta's template id (`meta_id`; another name's id is never the row's). Its
  body, footer and display stay ours, nothing is imported, a DRAFT counts as absent, and a row the CRM lacks
  is never marked missing (only `last_checked_at` moves; a real absence is caught on send by 132001).
  Saving a line as crm syncs it once.
- **«إرسال إلى ميتا» on a crm row** (`POST /messaging/templates/:key/submit`) goes through the CRM under the
  same name and language and is saved pending with the returned `meta_id`. The web shows the button exactly
  when the API accepts it (`crm/crm-submit.ts`): not_submitted, missing, or rejected **without** a `meta_id`,
  never a document header, never a row the CRM knows by another name or language (teacher_new_student →
  teacher_lesson_v2, or a crm_name / crm_language: «تُدار في لوحة CRM», so our body is never posted under the
  CRM's own template). A document header (the CRM uploads no sample PDF) reads «تُنشأ في لوحة CRM» and a
  rejected row Meta already holds (the CRM API has no edit) «تُعدَّل في لوحة CRM», each with its reason
  (the API answers 409 `crm_managed` for both, before any call).
- **A key without the template scopes:** the CRM answers 403 «missing the 'templates:read' scope»; the line's
  sync reads `crm_scope_missing` (message = the scope) and a submit 502 `crm_scope_missing {scope}`, both in
  words naming the scope and «التواصل» ← «الحماية» ← «مفتاح واجهة نظام CRM». No row is touched. A 403
  naming no scope stays `crm_auth`. «افحص الخطوط» reports it before any sync: `crm_template_scopes_missing`
  from the same `GET /me` (no other call).
- The manual «علِّمه معتمدًا / علِّمه غير متاح» marks and «اسم القالب في CRM» stay as the fallback; the next
  sync overwrites a mark whenever the CRM lists the template.

**Webhook `POST /webhooks/wacrm`** (public, raw body, never in the activity log). `X-Wacrm-Signature:
t=<unix>,v1=<hex>` with v1 = HMAC-SHA256(`WACRM_WEBHOOK_SECRET`, `${t}.${rawBody}`), constant-time; `t` more
than 5 minutes from now = 401 (replay); unset secret = every POST 401. Deduped on the payload `id` (in memory
per instance, 10 min; a duplicate elsewhere is harmless, statuses only move forward; a failed write answers
500 and forgets the id). `message.status_updated` → the existing delivery-status path by `wa_message_id`
(ticks; the CRM's conversation id is never stored on a row, only kept on the event for the confirm below).
`message.received` (owner 2026-11-21: «if the user sent a message to the notification line send it to
chatline») → mirrored into the inbox, below. `conversation.created` → logged, 200.

**Messages to the notifications number → the inbox** (`webhook/crm-inbound/`). The CRM's `data` is
`{conversation_id, contact_id, whatsapp_message_id, content_type, text}` (no phone). The receiver parses it
(zod), stores it in `crm_inbound_queue` keyed by the wamid (migration `20261121000100`, RLS, service role
only; a re-sent delivery is a no-op) and answers 200 (500 only when that insert fails), then kicks
`CrmInboundJob` (worker; also every minute). The job reads `GET /contacts/{contact_id}` (phone → E.164 by the
shared normaliser, name); a phone on an active teacher (`teachers.phone_e164`, status active) is not
mirrored (owner 2026-11-22: «teachers can only use platform chat»): its row is deleted and the message
stays only in the CRM (which auto-replies). Otherwise, for a file, `GET /conversations/{id}/messages` (its `media_url`, the CRM's public
`chat-media` copy; the mime from the link's extension), then `InboundService.handle` with line
`notifications` (stamped only while the chat line is configured; module mode: the crm notifications number):
the person's existing thread (a new person → a new lead), unread, the staff push, the usual line marker
«خط الإشعارات». A file is stored as an imported CRM file (body = the link, fetched from `crm_media_host`;
legacy rows without a number too); its caption is not kept. A failed lookup or write keeps the row
(`attempts`, `next_at`: 30 s doubling, at most 1 h), never dropped; the row is deleted once stored. A
duplicate never makes a second row (`messages.wa_message_id`). Replies go out from the number last written to, so
from this line while its window is open (docs/23c decision 6). Owner step: after deploy press «ربط علامات التسليم من نظام CRM تلقائيًا» once:
the endpoint is re-registered with `['message.status_updated', 'message.received']`
(`CRM_WEBHOOK_EVENTS`); the key needs `contacts:read`, `conversations:read`, `messages:read`.
Never sends anything. Checked against wacrm `98b5bd2` (`src/lib/webhooks/sign.ts`, `deliver.ts`): same header,
same `t=…,v1=…` format, the HMAC key is the whole `whsec_…` string (never base64-decoded), 300 s tolerance,
envelope `{id, event, occurred_at, account_id, data:{whatsapp_message_id, conversation_id, status}}`.

**Confirming an uncertain send** (incident 2026-11-15: a template send took the CRM ~18 s, our 15 s abort
marked it `uncertain` although the family got it; the owner: confirm with the CRM, do not raise the timeout).
Code: `webhook/crm-confirm/`, lookups `drivers/crm/crm-lookup.ts`. A row it may confirm: outbound, `failed`,
no `wa_message_id`, `error_code` `uncertain` / `crm_uncertain`, created in the last 6 h, sent through the CRM
(its number's driver in module mode, else its line's).
- **Main path, the CRM's status webhook.** A `message.status_updated` for a wamid no row holds first reads our
  db: no such crm row (the normal case: staff sent it from the CRM's dashboard) → nothing, no CRM call.
  Otherwise `GET /conversations/{conversation_id}/messages?limit=50` (finds the item with that wamid) and
  `GET /conversations/{conversation_id}` (its contact's phone, made E.164 with `waIdToE164`).
- **A failure that comes before its message id** (`webhook/status/`): Meta's refusal may reach us before the
  CRM's answer to our send, and the CRM reports it once. A `failed` status for an id no row holds is looked
  up once more after 10 s, off the request (the CRM has its 200 by then); still unknown → dropped and
  logged with the last 4 characters of the id. In memory only: a restart within the 10 s loses it, and a
  renewal message then ends as `not_delivered` after 48 h (docs/30 §6).
- **The read** is every uncertain row of the last 6 h 10 min (newest first, at most 500; a full read is not
  trusted and confirms nothing), kept to the crm ones in code. One CRM account = one WhatsApp number is
  assumed: every crm line and number shares `WACRM_API_BASE` / `WACRM_API_KEY`.
- **Fallback sweep** `crm-confirm-sweep`, every 5 min, rows 2 min – 6 h old, at most 10 a pass (those
  never tried, or tried longest ago, first: no row starves the others):
  `GET /contacts?search=<E.164 digits>` (the contact whose phone is exactly the row's E.164), `GET
  /conversations?contact_id=…` (first 3), then the same messages list.
- **One matcher** (`crm-match.ts`) for both: same E.164; the row created within [CRM `created_at` − 10 min,
  + 1 min]; a template row whose CRM name (`crmTemplateName`, or its `meta_name`, as `crm-body.ts` may send
  it) is the item's `template_name`, or a text row whose body equals `content_text` after folding whitespace;
  an outbound item whose wamid no row holds. Exactly ONE row, else nothing changes (counts logged, the
  phone's last 4 digits only). Both paths also need exactly one CRM message for the row (a resend from the
  CRM's dashboard within the window leaves it as is).
- **One compare-and-set** (still failed, no wamid, still uncertain; the `ManualEchoRepo` shape): the wamid,
  the event's status (sweep: the CRM item's), `sent_at` = the CRM's `created_at`, error cleared; then
  `stampDelivered`. Later statuses move it on as any row; a status that lost the race to another status of
  the same wamid moves the row once it holds the wamid.
- **Never a resend, never a pause.** No match leaves the row uncertain for staff. The lookups have their own
  error handling (5 s each, never the sender's plan or credential hold, never a push, nothing marked
  failed): a 401 / 403 logs «CRM key lacks <scope>: uncertain sends are not confirmed» once per process
  and stops; a 429, a 5xx or a timeout skips the pass.
- **Scopes** (the owner adds them to the notifications line's CRM key, in the CRM): `conversations:read`,
  `messages:read`, `contacts:read`. «افحص الخطوط» lists the missing ones as `crm_read_scopes_missing`
  («ينقص مفتاح واجهة نظام CRM صلاحية …، فلا يُؤكَّد …»).
- **Staff see** a failed `uncertain` / `crm_uncertain` row as «لم يتأكد الإرسال بعد» (same «!» and saffron
  tone, `bubbleWord` in `packages/shared` ticks.ts, web and mobile), reason «قد تكون وصلت. ننتظر تأكيد نظام
  CRM؛ لا تُعِد الإرسال قبل التحقق من واتساب.», never «لم تُرسل».

**Delivery ticks: one click in «التكاملات»** (owner 2026-11-01). wacrm `98b5bd2` has no UI for outgoing
webhooks (its public API only), and it shows an endpoint's signing secret once, at creation. So under
«نظام CRM» an admin presses «ربط علامات التسليم من نظام CRM تلقائيًا» →
`POST /settings/integrations/crm-webhook` (settings.write, like the secrets PUT). With the notifications line's
own CRM key (needs scope `webhooks:manage` besides `messages:send`) the API:
1. lists the CRM's webhooks (ids must be uuids, else nothing is done);
2. creates one endpoint for `message.status_updated` at `<API_PUBLIC_URL>/webhooks/wacrm`;
3. stores the returned secret (`whsec_` + base64url) as `WACRM_WEBHOOK_SECRET` through the «التكاملات» write
   path (Vault, overlay reload, worker kick; audited as `secret_set:WACRM_WEBHOOK_SECRET` with the endpoint id);
4. only then deletes the older endpoints aimed at the same url (they sign with secrets we no longer hold), best
   effort: a 404 counts as deleted, a failure is logged by id and never fails the request.

A failed create or store leaves the older endpoints as they were. The answer is `{data:{id, url, events,
replaced}}`: the secret never reaches a response, log, error, audit row or the page. Refusals, by code (the page
words them): 409 `crm_line_required` (notifications line not on crm, or base / key missing), 409
`crm_base_insecure` (`WACRM_API_BASE` not https: the key is never sent in clear), 409 `public_url_required`
(`API_PUBLIC_URL` unset, not https on a domain, or with a path: it must be the bare origin), 502
`crm_key_refused` (401), `crm_scope_missing` (403: the key lacks `webhooks:manage`), `crm_failed`,
`crm_bad_answer` (a 201 without a valid secret: the endpoint it made is deleted), 500 `secret_store_failed`
(the new endpoint is deleted, best effort). **On `secret_store_failed` press again**: the store path cannot tell
a failed Vault write from a failed reload, so the endpoint goes in both cases and a second press links cleanly.

Before pressing, and after:
- **The CRM must reach the API at a public address** (`api.<domain>`): wacrm's SSRF guard refuses private,
  loopback, link-local or CGNAT targets at delivery, and auto-disables an endpoint after 15 consecutive failed
  deliveries (press again once the address is fixed).
- **Least privilege**: after linking, remove `webhooks:manage` from the CRM key (keep `messages:send`); add it
  again only to re-link.
- Removing `API_PUBLIC_URL` also disables this button (`public_url_required`); the endpoint already in the CRM
  keeps delivering until it is deleted there.

Code: `apps/api/src/modules/messaging/webhook/crm-register/`.

**Lines check.** A crm line makes one call, `GET /me`: ok, key refused (`errors[0].credential = 'crm'`), or
`crm_send_scope: false` (no `messages:send`); `crm_template_scopes_missing` (the `templates:read` /
`templates:write` the key lacks, docs/39; null when `/me` failed), shown under the line as «ينقص مفتاح واجهة
نظام CRM صلاحية …»; plus `crm_webhook_secret` (set or not, never the value). Never a test message.

**Mapping to the old script** (owner 2026-10-25: «add a similar integration»). The CRM holds the templates
of the academy's old Google Apps Script («نظام تسجيل الطلاب», CRM.gs), which sent through the same
`/api/v1/messages`. Per template, `message_templates.crm_name` / `crm_language` (migration
`20261025000680_template_crm_name.sql`, expand-only) are what the crm driver sends **instead of** `meta_name` /
`language`, read only while the template's line is on crm (the meta and kapso drivers never read them). Set on
«القوالب» for a crm line's row: «عدّل اسمه في نظام CRM» → name / language (blank = the default) →
`PUT /messaging/templates/:key/crm-name` (templates.manage, audited `template_crm_name_set`, 409 `not_crm_line`
when setting a name on any other line; clearing both back to the default works on any line; Meta's name rules
checked in the form and by the API). A crm_name equal to `meta_name` (the CRM's copy of the Meta template) sends the
Meta values, never the producer's CRM values.

| Ours (`key`) | The CRM's template | Values |
|---|---|---|
| `booking_confirmation` / `_meet` / `_plain`, `lesson_reminder` (`lesson_reminder_v2` on Meta) / `_meet` / `_plain` | same names (no change) | the meta driver's values |
| `teacher_new_student` | `teacher_lesson_v2` (default, no crm_name needed) | body, its four slots [{{1}} teacher, {{2}} students with their codes «سهيلة (AB-0101) ومريم (AB-0102)», {{3}} the first lesson's time in the teacher's tz, {{4}} its duration «45 دقيقة»] (until 2026-11-07 five values went and the CRM shifted time and duration); URL buttons by index: 0 «ادخل الحلقة» = `classroom/<lesson id>`, 1 «تقرير الحلقة» = `teacher/report/<lesson id>` (**wrong on the real template**, see below) |
| `teacher_lesson_reminder` / `_meet` (the same-day reminder, since 2026-10-31: the CRM's account has no `teacher_lesson_reminder_meet`, Meta #132001) | `teacher_lesson_reminder` (default, the old script's own teacher template, no buttons) | body [teacher, one line: «<the lesson's time in the teacher's tz> · سهيلة (AB-0101) ومريم (AB-0102) · رابط الحلقة: <join> · تقرير الحلقة: <report>»]; no buttons; `<report>` is the teacher's short no-login report link («Teacher report link» below) |
| `report_ready` | `session_report_pdf` (since 2026-11-05: `crm_name` set by migration `20261105000301`) | ONE template call: header DOCUMENT = the report PDF (7-day signed URL); body [student, the lesson date `dd/MM/yyyy` in the guardian's tz, the teacher's display name, the family's «رأيك يهمّنا» short link]; trial lessons too («Report flow» below). The old two-call flow (`report_session` / `report_trial_session`) is still in the code but those templates are PENDING_DELETION on Meta: never set them |

The teacher alert's CRM values are built by `teacherLessonCrm`, the teacher reminder's by `teacherReminderCrm`
(both `reminders/plan/teacher-lesson.crm.ts`; the reminder read adds `students.code`), into `template_params.crm`
beside the Meta values (the alert's {{1}}–{{3}}, the reminder's {{1}}–{{2}} and Meet code; the Meta path is
unchanged). The reminder's line is one line for Meta (no newline, no tab, never 4 spaces in a row); its texts are
`templates.teacherReminderCrm` / `teacherReminderCrmStudent` in ar.json; `<join>` is the lesson's own link as the
reminders send it (Meet, the teacher's fixed link, our classroom when LiveKit runs it), else our classroom, and
`<report>` the teacher's no-login report link for that lesson, shortened (`<API>/r/<code>`, «Teacher report link»);
our own classroom page is shortened too (a Meet or a teacher's fixed link is sent as it is). Without the secret or
the web origin, or when a short link fails, the long pages go (`<WEB_ORIGIN>/classroom/<id>`,
`<WEB_ORIGIN>/teacher/report/<id>`, login required). The same one-line {{2}} goes on the crm driver and on the
meta driver's WABA path (#622), since both send `params.crm.body` for `teacher_lesson_reminder`; an empty `buttons` sends no `buttonParams` (not even the Meet code). The old script's default
name carries the CRM values even when it equals `meta_name` (`teacher_lesson_reminder`). A row without its `crm`
part (queued before this change, or a value missing: no teacher name, a student without a name or code, no web
origin, the alert's end time) goes as before, `meta_name` with the Meta values (`crmRowName`): a `_meet` row then
asks for `teacher_lesson_reminder_meet` and fails with #132001 again; an admin's crm_name is always sent as set.

### Short links (owner 2026-11-05: «make an in-house URL shortener instead of Vercel»)

The platform makes its own short links and **no longer uses the old Vercel redirector**
(`vercelayat-r.vercel.app`). Table `short_links` (migration `20261105000300`: `code` ≥ 8 base62 characters from
crypto random, `target_url`, `kind`, `subject`, `created_at`, `expires_at` null = never; `unique (kind, subject)`;
RLS on with no client policy: service role only). `GET <API>/r/<code>` (public, rate-limited 60 a minute per IP
and 20 per IP and code, shared through `rate_limit_take`) answers 302 to the target, unknown or expired 404 with
a short Arabic text (`shortLinks.notFound`), never cached. **No open redirect**: only the server writes targets,
and `ShortLinks.forTarget({ kind, subject, url, expiresAt })` refuses any target that is not https on our own
origins (every `WEB_ORIGIN`, `API_PUBLIC_URL`) or `meet.google.com` (no other host, no http, no `javascript:`, no
user:password, no other port). Idempotent: the same kind + subject keeps its code, its target and expiry
refreshed. The base is the setting `short_link_base` («القيم» → التقارير; empty = `API_PUBLIC_URL` + `/r/`), so
a short domain later is that one value (it must serve `/r/<code>` from the API). Kinds: `teacher_report`
(subject = lesson id), `classroom` (lesson id), `feedback` (`<lesson id>:<student id>`). Code:
`apps/api/src/modules/platform/short-links/`.

#### Managed links for the admin and sales (owner 2026-11-17)

«a url shortener that saves the code in the db and the target url and the number of allowed users and if it is
user specified or not and if it should be sent via whatsapp … if they are system users show me who they are, if not
we will require whatsapp otp», «link is many to many with the users». Server only in this round (the screens are being
designed). Code: `apps/api/src/modules/platform/short-links-admin/`; bodies and views: `packages/shared/src/short-links/`.

**Tables** (migrations `20261117130100`–`130300`; RLS on, no client policy, no grant to anon / authenticated: the
API's service role only; times UTC):
- `short_links` gains `id` (uuid, the audit rows' entity id), `created_by` (profile), `title`, `max_users` (null =
  unlimited, distinct visitors), `audience` (`anyone` | `listed`), `send_whatsapp`, `status` (`active` | `expired`
  | `revoked`). A managed link is `kind = 'managed'`, `subject = code`, always with a title and an expiry. System
  links keep the new columns' defaults (active, anyone) and work exactly as before.
- `short_link_users`: the many-to-many link ↔ user list: `code` (fk, on delete cascade), `profile_id` and/or
  `phone_e164` (E.164, at least one), unique per link and profile and per link and phone, `added_by`, and the
  WhatsApp state `send_status` (`not_sent` | `queued` | `failed`), `send_error`, `send_attempts`, `sent_at`.
- `short_link_visits`: one row per DISTINCT visitor per link: a signed-in `profile_id` OR a verified `phone_e164`
  (exactly one), `matched_profile_id` / `matched_guardian_id` when a verified phone belongs to a known login or
  family number, `first_at`, `last_at`, `opens`. `short_link_record_visit()` writes it under a lock on the link
  row, so max_users holds under parallel opens.
- `login_codes` takes purpose and subject kind `short_link`.

**Permissions**: `short_links.manage` (system admin and sales) on every admin route; `short_links.all` (admin) sees
and changes every link, without it a user sees only the links they made (others' answer the same 404).

**Admin routes** (zod bodies in `@ab/shared`):
`GET /short-links` (paged; `status`, `owner`, `search` on the title) · `GET /short-links/people?search=` (the
picker: enabled profiles by name or phone; the existing `/users` search needs `users.read`, which sales lack) ·
`GET /short-links/rules` (what the forms start from: `defaultDays`, `purgeDays`, the allowed `hosts`, and with
`short_links.all` the `owners`, everyone who made a link, for the filter) ·
`POST /short-links` (`title`, `targetUrl`, `expiresAt` default now + `short_link_default_days`, `maxUsers`,
`audience`, `profileIds[]`, `phones[]` E.164, `sendWhatsapp`) · `GET /short-links/:code` (the link, its users with
their send state, its visitors: system users by name and role, verified phones with the matched person and family)
· `PATCH /short-links/:code` (title, expiry: a new one reactivates an expired link, max users, the user list
which replaces the old one; kept rows keep their send state) · `POST /short-links/:code/revoke` ·
`POST /short-links/:code/resend`. Targets: https on our web / API origins, Google Meet, or a host of
`short_link_extra_hosts` (400 `target_not_allowed`). Audit rows (entity `short_links`): `short_link_create`,
`short_link_revoke`, `short_link_resend`.

**Gate flow**: `GET /r/<code>` of a managed link answers 302 to the web gate `<WEB_ORIGIN>/l/<code>` (system links
keep the direct 302; an expired or revoked link is the usual 404). The gate's public API (60 a minute per IP, 20 per
IP and code; never cached; unknown and system codes are the same 404 `short_link_not_found`):
`GET /public/short-links/:code` (title, `state` open | gone, `goneReason` expired | revoked | null,
`needs: sign_in_or_code`, `codesAvailable`; never the
target) · `POST …/open` with the caller's JWT (a signed-in user: the visit by profile) · `POST …/otp/start`
`{ phone }` (any country; always 202; a code goes out only while the link is live and, for a listed link, only to
a listed phone) · `POST …/otp/verify` `{ phone, code }` (401 `invalid_code`). The codes are the family sign-in's
(`SHORT_LINK_CODES` port on `CodeIssuer`: HMAC, TTL and attempts from the settings, per-phone limits, the
site-wide breaker, `account_code` on the chat line), bound to (link, phone). `open` and `verify` answer
`{ outcome: 'open', target }` or `{ outcome: 'gone' | 'not_allowed' | 'limit_reached' }`.

**Decision table** (`gate.decision.ts`, first row wins):

| # | condition | outcome |
|---|---|---|
| 1 | revoked, expired, or past `expires_at` | `gone` |
| 2 | audience `listed` and the visitor is not a listed user (by profile, by phone, by its matched login, or as a listed profile's phone on file) | `not_allowed` |
| 3 | `max_users` distinct visitors already, and the visitor is NEW | `limit_reached` |
| 4 | otherwise | record / increment the visit, `open` with the target |

**WhatsApp send** (on create when `sendWhatsapp`, and on resend): to every listed user's phone (a profile's phone
from its login, else its teacher row, its family row, its student's family) through the Outbox, ALWAYS the
template `short_link` on the NOTIFICATIONS line; dedup key `short_link:<code>:<user row>:<attempt>`. Until the
template is approved every row is recorded `failed` / `template_not_approved`: never free text, never another line.

**Template the owner creates in Meta** (seeded `not_submitted` in «القوالب»): name `short_link`, language `ar`,
category UTILITY, body:

```
السلام عليكم ورحمة الله وبركاته
أرسلت إليكم أكاديمية آيات البيان رابطًا بعنوان: {{1}}
يمكنكم فتحه من الرابط {{2}} أو من الزر أدناه.
```

footer «أكاديمية آيات البيان», one URL button «فتح الرابط» → `https://app.ayatalbayan.com/l/{{1}}` (the button's
`{{1}}` is the link's code). `{{1}}` = the title, `{{2}}` = the short URL.

**Cron** (`LinkExpiryJob`, in-process Ticker on the worker; pg_cron is not enabled): every 15 minutes active managed
links past `expires_at` become `expired`; once a day managed links whose `expires_at` is older than
`short_link_purge_days` are deleted with their users and visits. Both by cutoff: a second pass changes nothing.

**Settings** («القيم» → التقارير, config-in-db, seeded by the registry): `short_link_default_days` (7),
`short_link_purge_days` (30), `short_link_extra_hosts` (empty; comma separated hosts, e.g. `forms.example.org`).

### Teacher report link (owner 2026-11-05: «activate reports from teacher»)

9 of 11 teachers have no platform account, so the reminder's report link needs no login. The token is
`base64url(lessonId | teacherId | exp).signature` (71 characters, `common/http/pair-token.ts`), an HMAC with the
existing `FEEDBACK_TOKEN_SECRET` under its own context (a family's feedback token never opens a report and the
reverse). It grants ONLY that lesson's report for that lesson's teacher: `GET /public/teacher-report/:token` (the
form, drafts made on first open), `PUT …/reports/:id/draft`, `POST …/reports/:id/submit` and the v2 pair
(`…/reports/:id/v2/draft|submit`). Every call checks again: the signature and its expiry, the lesson still taught
by that teacher (404 `link_not_found`), from the lesson's start (409 `link_not_open`) until its end +
`report_teacher_edit_hours` (410 `link_expired`), the report one of that lesson (404). The writes run the SAME
services as the signed-in routes (`ReportsService`, `ReportSubmitService`, `ReportV2Service` with a `LinkCaller`),
so drafts, versions, the lesson outcome, the PDF and report_ready behave exactly the same; the edit window after a
submit is the teacher's (`canEditReport` with `report_teacher_edit_minutes`, docs/46: the link's own lifetime above
stays on `report_teacher_edit_hours`). Actor = the teacher's auth user when they have one, else none; a
submit also writes an audit row `teacher_link_submit` naming the teacher and the lesson. Rate-limited (120 a
minute per IP, 60 per IP and link). No attachments on the link (they need a session). Web page: `/teacher-report/<token>`
(no sign-in); signed-in teachers keep `/teacher/report/<id>`. Since 2026-11-06 the reminder carries the page
itself (no short link). Code: `apps/api/src/modules/reporting/reports/teacher-link/`.

**Since 2026-11-14 the sent link is the signed-in portal page** (owner: «send the portal url that is
authenticated instead of the opened form»). `TeacherReportLinks.forLesson` gives `<WEB_ORIGIN>/teacher/report/<id>`
and no token; teacher_lesson_v3's fixed button `…/teacher-report/{{1}}` now carries the lesson id, and the web
route redirects a lesson id to `/teacher/report/<id>`. A signed-out teacher goes to `/login?redirect=<that page>`
(then `/account-setup?redirect=…` on a code-made login) and lands on the report after signing in; only a
same-origin path (`/…`, not `//` or `/\`) is followed. Tokens sent before keep the no-login form and its
`/public/teacher-report/:token` API until the lesson's end + `report_teacher_edit_hours`, then expire on their own.

### teacher_lesson_v3, the join link and the legacy report bridge (owner 2026-11-06)

«now we no more need url shortener»: the teacher's links are no longer shortened (`GET /r/<code>` keeps
answering links already sent; `short_links` stays; the report PDF's feedback link still uses it).
`teacher_lesson_v3` (migration `20261106001300`, UTILITY, ar, notifications line, not_submitted until the admin
submits it): body {{1}} teacher, {{2}} students, {{3}} codes, {{4}} time in the teacher's tz, {{5}} duration,
{{6}} the meeting link (also in the text; a platform lesson names `/classroom/<id>`, then its stored
link as «الرابط الاحتياطي», and so do the older reminder's {{2}} and the CRM line: `withBackup`); URL buttons «ادخل الحلقة» `https://api.ayatalbayan.com/join/{{1}}` and
«تقرير الحلقة» `https://app.ayatalbayan.com/teacher-report/{{1}}` (a button only; {{1}} = the lesson id since 2026-11-14). Definition:
`packages/shared/src/messaging/templates/teacher-lesson-v3.ts`; a send fills each URL button from
`template_params.buttons` by URL order. Once approved, the same-day teacher reminder and the new-student alert
go as it (their dedup keys unchanged); until then they keep their templates with direct links.
`GET <API>/join/:token`: a pair token (context `teacher-join|`, the lesson's end + 2 h) → 302 to the lesson's own
room (its stored http(s) link, or `/classroom/<id>` for a platform lesson or none), only while the lesson is
still the token's teacher's and not cancelled/moved; else the `shortLinks.notFound` page. `GET <API>/report-link/
legacy/*` (the old Vercel redirector forwards `/r/<path>` there): `teacher/report/<lessonId>` or the old Apps
Script's `<AB-code>/<teacher name>/<…>` (the pair's lesson started in the last 24 h, else its next one today) →
302 to that lesson's signed-in report page (`/teacher/report/<id>`, since 2026-11-14); anything else the same «invalid link» page. Rate-limited per IP a
minute (/join 60, legacy 10: its old shape is not signed) and 20 per IP and link. Code: `apps/api/src/modules/teaching/lesson-links/`.

### teacher_lesson_v4: the Google Meet and report buttons (docs/71 Part 0)

`teacher_lesson_v4` (migration `20261217000500`, not_submitted until the admin submits it) keeps v3's {{1}}–{{5}};
{{6}} is the meeting place: «غرفة الأكاديمية: <classroom> · وزر «Google Meet» رابط احتياطي» on a platform lesson
whose classroom is named, else «عبر زر «Google Meet» أدناه». Buttons: «Google Meet» `https://api.ayatalbayan.com/meet/{{1}}`
and «تقرير الحلقة» as v3. `GET <API>/meet/:token`: a pair token of context `teacher-meet|` (a `/join` token never
verifies), the lesson's end + 2 h, the lesson still the token's teacher's and not cancelled or moved, read now → 302
to its stored link (`storedLink`: http(s), no credentials), else the same «invalid link» page; rate-limited as
`/join`. Once approved, the same-day reminder and the new-student alert prefer it over v3 (`TEACHER_LESSON_KEYS`,
newest first) for a lesson with a usable stored link; a lesson without one keeps v3. On a crm line it goes by its
`crm_name`, else `meta_name`, as v3.

### Report flow: report_ready → session_report_pdf (owner 2026-11-05)

`report_ready` goes as the WABA's approved `session_report_pdf` (ar, Utility) on the notifications line, the same
name on the crm driver and on Meta direct (#622): migration `20261105000301` sets only the report_ready row
(`crm_name` / `crm_language`, `header_format` document, its four-value body, status approved). Values
(`report-ready.ts`): header = the PDF; {{1}} the student's name, {{2}} the lesson date `dd/MM/yyyy` in the
guardian's tz, {{3}} the teacher's display name, {{4}} the family's «رأيك يهمّنا» link for that lesson and student
(`FeedbackLinks`: the live link the admin's request would send, else a new 14-day one; answered = the page says
so), shortened (kind `feedback`); without a feedback link the academy's web address goes (logged). Trial lessons
use the same template. ONE template call, so the PDF can never go twice; dedup stays `report_ready:{report id}`.
Since docs/46 (PR B) it is queued when the teacher's edit window closes (first submit + `report_teacher_edit_minutes`
+ 60 s), with the final version; `report_ready_teacher` goes with it while `sent_at` is null (not only version 1).
A row queued before this change carries two values and is refused before any call (Meta's 132000), never sent
with the wrong ones. The CRM's `report_session` / `report_trial_session` are PENDING_DELETION on Meta: never use
them. Fallback, not needed today (the crm driver sends a document header as `headerMediaUrl`):
`session_report_link` (no header; {{1}} student, {{2}} date, {{3}} teacher, {{4}} report URL, {{5}} feedback URL).

**teacher_lesson_v2's real buttons (read from the old script, 2026-10-31).** «ادخل الحلقة» is
`https://meet.google.com/{{1}}` and «تقرير الحلقة» is `https://vercelayat-r.vercel.app/r/{{1}}`, a redirector to the
**old Google report form** (`/r/<a>/<b>/<c>` → the form, prefilled). They are not `<WEB_ORIGIN>/{{1}}` (an earlier
note here said so, never verified). So `teacher_new_student`'s two suffixes on a crm line open a broken Meet URL
(`meet.google.com/classroom/<id>`) and the old form: **owner decision pending** (send a Meet code and the old form's
values, a new CRM template with platform buttons, or a crm_name to a template without buttons); not changed yet.
These two base URLs are fixed inside the Meta template, so the platform cannot point them at its own short links:
the only template that still opens the Vercel redirector is this one (owner follow-up, 2026-11-05).

**The old script's report flow (superseded 2026-11-05 by «Report flow» above; kept for the record).** The report kind is `template_params.crm.report` (`report-ready.ts`, from `schedule_rules.package`). The report flow is two calls
from one row: the document first (a failure there fails the row as today, nothing sent); if the template call
fails after the PDF went, the row fails as **`uncertain`**, never resent automatically, so the PDF never goes
twice on its own. Its text says which: «the CRM refused its template» (a CRM code; the code and a refused key's
credential flag are kept) or «its CRM template may have gone too: check the CRM before a retry» (timeout, 5xx,
a 2xx without wamid). **A manual retry (M1) sends both again**, the PDF included: the row does not record that
the document went (follow-up: keep the document's wamid on the row and skip it on a retry); the row's wamid (ticks) is the template's.
Dedup stays `report_ready:{report id}`: one row per report, whatever its version.

**Not known: the variables of `report_session` / `report_trial_session`.** The old script's exact values are not
in this repo, so the platform does not guess: report_ready keeps its own path by default, and the flow above
sends the two templates **without variables**. Owner: switch it on (`crm_name` = `report_session` on
report_ready) only after checking in the CRM that both templates have no variables (and no buttons); if they
do, keep report_ready (the CRM must then hold an approved `report_ready` with a document header) and tell us
their variables to map them.

**Limits.** Template sync and submit go through the CRM (docs/39); a document header or a rejected row is
made in the CRM dashboard; the CRM must hold **the same template names and languages** as our registry (`meta_name`, `language`, or the row's
`crm_name` / `crm_language` / the old script's default), and
**the same buttons in the same order** (`buttonParams` is keyed by the button's index); no
inbound media; no idempotency (an uncertain send is the admin's call); a document header or the report PDF goes
as a link and the CRM shows its own file name, not ours (`AB-nnnn_<date>_تقرير-الحلقة.pdf` is lost); best-effort webhooks (a missed tick stays «sent»). The CRM's
`message.received` is mirrored into our inbox (2026-11-21, above); the CRM's own bot reply is unchanged.

### Switching the notifications line to the CRM (owner steps)

1. In the CRM: Settings → API keys → New key with scopes **`messages:send`**, **`templates:read`** and **`templates:write`** (docs/39); copy it (shown once).
2. «التواصل» ← «الحماية» → «نظام CRM»: `WACRM_API_BASE` = `https://<crm-host>/api/v1`, save the key as `WACRM_API_KEY`.
3. Give that key the scope **`webhooks:manage`** too, then press «ربط علامات التسليم من نظام CRM تلقائيًا» under «نظام CRM» (after step 4: it needs the notifications line on crm). It registers the delivery-ticks webhook and stores its secret as `WACRM_WEBHOOK_SECRET` («Delivery ticks: one click» above). Then remove `webhooks:manage` from the key again.
4. Set `WA_PROVIDER` = «نظام CRM» (web «التكاملات», or on the phone «التواصل» → «نظرة عامة» → «مزوّد الإرسال لكل خط»: pick «نظام CRM», check the missing keys it names, confirm «سيُرسل هذا الخط عبر نظام CRM»; same audited save), save, press «افحص الخطوط»: the line must show «نظام CRM», nothing missing, «مفتاح واجهة نظام CRM صالح ويملك صلاحية الإرسال».
5. On «القوالب», press «مزامنة» on the notifications number: every row the CRM holds under its name reads the CRM's status. Review the rest (statuses carry over from the last Meta sync): mark each one the CRM holds under another spelling approved with «علِّمه معتمدًا في نظام CRM» → «تأكيد الاعتماد» (or fix its CRM name, step 6, and sync again), and each one it lacks «علِّمه غير متاح».
6. On «القوالب», review the **CRM names** (the line under each crm row's buttons, «في نظام CRM: …»): teacher_new_student must read `teacher_lesson_v2` (its buttons: see «teacher_lesson_v2's real buttons»), teacher_lesson_reminder and teacher_lesson_reminder_meet `teacher_lesson_reminder`; correct any name or language the CRM spells differently with «عدّل اسمه في نظام CRM». For the old script's report flow set report_ready to `report_session` only after the check in «Not known» above.
7. Send one test to a number in `WA_ALLOWED_RECIPIENTS` before removing the guard.
8. **Rollback:** set `WA_PROVIDER` back to «Meta مباشرة» (or Kapso). Nothing else changes; the hand-set statuses are re-synced by the next Meta sync **that reads the list** (a failed read touches no row: with a dead Meta token, re-check «القوالب» by hand).

`tools/wa-stub` serves a minimal CRM under `/crm/api/v1` (`GET /me`, `POST /messages`, Bearer, `{data}` /
`{error}` envelope; `crm.apiKey` / `crm.scopes` options) for api tests and e2e. Keys: `WACRM_API_BASE` plain
URL (group `wacrm`), `WACRM_API_KEY` / `WACRM_WEBHOOK_SECRET` Vault secrets (migration
`20261025000640_wacrm_driver.sql`, expand-only; ship with the `migrate` input ticked). The CRM names: migration
`20261025000680_template_crm_name.sql` (two nullable columns, expand-only, idempotent; ship with `migrate` ticked).

**Mobile.** «التواصل» → «نظرة عامة» shows «مزوّد الإرسال لكل خط»: each line's driver (Meta مباشرة / Kapso /
نظام CRM) as radio pills. A pick never saves alone: it lists the key NAMES that driver still lacks
(`driverKeys` in packages/shared, an approximation of the API's `lineGaps`; «افحص الخطوط» on the web stays the
final word) and asks «سيُرسل هذا الخط عبر …» first; the confirm sends `PUT /settings/integrations` with that
line's key only (settings.write, audited like the web); one save at a time. Without settings.write it is shown,
not offered; the keys themselves are still entered on the web (CRM and Kapso keys on «الحماية», the line ids
and tokens on «الأرقام» → «إعداد الخطوط السابق»). In module mode (`comms_source` = module) each number's own
provider sends and `WA_PROVIDER` is not read, so the section shows only a note pointing to «الأرقام». JS-only.

### Script relay: the old Apps Script sends through the platform (owner 2026-11-01)

Owner: «i want it to send to platform and platform send to crm with crm engine», «no need to enter new key, old
key is valid». The old Google Apps Script (not in this repo) sends its WhatsApp reminders, confirmations and
reports by calling the CRM's public API at Script Property `CRM_URL` + `/api/v1/…`. The API exposes the same two
routes, so the script reaches the CRM **through** the platform (`modules/messaging/whatsapp/relay/`):

- `GET /script-relay/api/v1/me` → `200 {data:{account:{name}, key:{scopes:['messages:send']}}}`.
- `POST /script-relay/api/v1/messages`, the script's body as it sends it today (`type` template / text /
  document; unknown keys stripped, `to` → E.164) → `201 {data:{message_id, whatsapp_message_id}}`.

**Auth = the script's own CRM key.** Public like `/webhooks/*` (no user JWT). The CRM holds two keys on one
account (11-01: «Apps Script - Booking messages», the script's, and «apis», the platform's `WACRM_API_KEY`), so
the `Authorization: Bearer` is accepted when it is the notifications line's own key (constant time, no call) or
when the CRM itself answers `GET /me` for it with the same `account.id` as the line's key and the
`messages:send` scope (`access/relay.keys.ts`; a verdict is remembered as the key's sha256, accepted 10 minutes,
refused 1 minute, and the line key's own account once). Both routes take one per-IP bucket first
(`relay.limit.ts`, `rate_limit_take`, 120 a minute like the CRM's own budget) → 429. The send
always goes with the line's key. No new key or secret. Wrong or missing key → 401; the CRM unreachable during
the check → 502; notifications line not configured or `WACRM_API_BASE` / `WACRM_API_KEY` unset → 503; invalid body → 422; failures use the CRM's
envelope `{error:{message, code}}`.

**What happens.** One `messages` row (outbound, line notifications, the module-mode number stamped, no lead,
guardian or staff, `created_by` null) is written first, with a readable body (template: `[name]` + its body
values; document: caption, file name, link), so it shows in the family's or teacher's chat with its ticks (the
`/webhooks/wacrm` status path matches its wamid). Then the body goes, unchanged in shape and with the CRM's own
template name (no translation through our templates table), through the notifications line's current driver
(`CrmWhatsappClient.sendBody`, or on a meta line `HttpWhatsappClient.sendBody`: the same body as Graph's
template / text / document message, `buttonParams` as URL-button suffixes; same allow-list). Not gated by «الرسائل التلقائية»: the script decides.
Idempotent (rule 8): `dedup_key` = `script-relay:` + sha256 of recipient, type, content and the 15-minute window,
so the script's retries (it retries 429 / 5xx with no key) send once. A CRM 4xx refusal answers the same 4xx (the
row is removed, nothing was sent, so a retry is a fresh send); a CRM 5xx or network error answers 502 and the
row is kept as «uncertain» (a retry in the window gets the first row back, unsent); a 2xx without a wamid is
201 and the row is «sent».

**Cut-over (owner step).** In the Apps Script project → Project Settings → Script Properties, change `CRM_URL`
only, to `<API origin>/script-relay` (production: `https://api.ayatalbayan.com/script-relay`, no trailing
slash needed). `CRM_API_KEY` stays as it is (any key of the CRM account with `messages:send`). The notifications
line may be on «نظام CRM» or, after «CRM → Meta» below, on Meta: the relay sends through the line's CURRENT
driver (`relay.line.ts`), the key is still checked against the CRM account, so `WACRM_API_BASE` /
`WACRM_API_KEY` must stay set while the script runs (unset → 503). **Rollback:** set `CRM_URL` back to the CRM's own URL (`https://crm.ayatalbayan.com`).

### CRM → Meta: the notifications line leaves the CRM (owner 2026-11-03)

Owner: «migrate to the platform notification leaving the crm». The CRM is connected to the SAME Meta WABA and
number, so every template it sends is already on that WABA under the CRM's names. Switching the notifications
line from `crm` to `meta` is a settings change only: **no new template, no migration**.

**One resolution for every driver** (`drivers/waba/`). A row's WABA name / language is `crm_name` /
`crm_language` (shown as «اسم القالب في واتساب», editable on crm and meta lines), else the old script's
default (`CRM_DEFAULT_NAMES`), else `meta_name` / `language`; its values are the producer's `params.crm` for
that template, else its own. The crm driver posts it to the CRM (`crm-body.ts`), the meta driver builds Graph
components from it (`waba-graph.ts`): the same template and values on either driver.

| Platform key | WABA template | Values sent |
|---|---|---|
| teacher_new_student | `teacher_lesson_v2` | body [teacher, «name (AB-nnnn)» students, time, duration] (4 slots); URL buttons 0 room, 1 report |
| teacher_lesson_reminder, teacher_lesson_reminder_meet | `teacher_lesson_reminder` | body [teacher, one line]; no button |
| report_ready (crm_name `report_session`) | the PDF as a document message, then `report_trial_session` / `report_session` | no variables |
| every other key (booking_confirmation(_meet/_plain), lesson_reminder (`lesson_reminder_v2`), _meet, _plain, …) | its `crm_name`, else `meta_name` | its own values and buttons |

A row queued without `params.crm` (a value missing) goes by its `meta_name` and own values on both drivers.

**Sync and missing.** On a meta line, a key whose WABA name differs from `meta_name` is read by that name: its
WABA template approved → the key approved (status, quality and reason only; the row keeps its own body,
buttons and `meta_id`), never missing because `meta_name` is absent. Those WABA templates (and both report
templates) are never imported as new rows. Meta's #132001 marks the key missing on a meta line as on a crm one
(`template-missing.ts`), only for the name it went as; the next sync restores it. Saving a line as meta
(«التكاملات» `WA_PROVIDER`, or a role's default number in «الأرقام») runs one sync of that line.

**Owner steps (Meta Business Manager, then the platform).**

1. Business settings → System users → a system user with **full control** of the notifications WABA; generate
   a token (never expires) with `whatsapp_business_messaging` and `whatsapp_business_management`, for the
   academy's Meta app.
2. «التواصل» ← «الحماية» / «الأرقام»: `WA_PHONE_NUMBER_ID`, `WA_WABA_ID`, `WA_APP_ID`, the token as
   `WA_ACCESS_TOKEN`, the app secret as `WA_APP_SECRET`, a random `WA_VERIFY_TOKEN`. Keep `WACRM_*` as they
   are (the script relay checks its key with them).
3. Meta app → WhatsApp → Configuration → Webhook: URL `https://api.ayatalbayan.com/webhooks/whatsapp`, verify
   token = `WA_VERIFY_TOKEN`; subscribe the field **messages**.
4. Subscribe the app to the WABA (`POST /{WABA_ID}/subscribed_apps` with the token, or Meta's UI).
5. «افحص الخطوط» (still on crm): «الجاهزية للإرسال عبر ميتا مباشرة» must show the app secret set, the
   verify token set and the app subscribed.
6. At a quiet hour (no reminder due in the next minutes), set `WA_PROVIDER` (or the notifications number's
   provider) to «Meta مباشرة» and save: the templates sync once. Check «القوالب» (the teacher keys and
   report_ready approved), then send one test to a number in `WA_ALLOWED_RECIPIENTS`.

**Never deregister the number** (`/deregister`, or deleting it in WhatsApp Manager): the CRM and the platform
share it, and the rollback needs it as is.

**Rollback:** set `WA_PROVIDER` (or the number's provider) back to «نظام CRM» and save. Nothing else changes;
the CRM sends again with the same names and values. Rows the meta line marked missing (#132001) stay missing
until marked approved again on «القوالب» («علِّمه معتمدًا في نظام CRM»).

### Files imported from the old CRM: our own copy of all of them (owner 2026-10-27 «Fix it»)

A family's photo or voice note imported from the old CRM is an inbound row with no Meta media id whose body is
only a public link to the CRM's own storage (`…/storage/v1/object/public/chat-media/…`). Anyone with that link can
open the file. The chat fetches one of these files once, when an admin first opens it, from the host in
`crm_media_host` («القيم» → «مضيف ملفات CRM القديم»; empty = such files are not fetched; the value is never in the
repo), and keeps it in the private `wa-media` bucket (`messages/crm-history/`).

**Copy all of them now** (`messages/crm-copy/`, `CrmMediaCopyJob`): while the switch `crm_media_copy_all`
(«القيم» → «نسخ كل ملفات CRM القديم الآن», default off) is on **and** `crm_media_host` is a host name, the API
copies, once a minute, a batch of 20 such rows (two at a time) through the same path an admin's open uses (same
host check, no redirect, 10 s timeout, size cap, one object per message, `media_path` set only where empty). A file
that fails three times is left as is and counted as failed; a row that cannot be ours (a body that is more than the
link, a file over the cap) is skipped. Only a real storage answer about the file (400, 404, …) counts as a failure:
when the CRM's storage does not answer (no connection, the timeout, 5xx, 429: `crm_unreachable`) no attempt is
counted, the tick stops with a warning in the API log and the next minute tries again. Turning the switch on again
re-arms every failed row (migration `20261028000920_crm_media_copy_retry.sql` deletes its non-skipped failure
rows); skipped rows stay skipped. When no row is left the switch turns itself off and one audit row
(`crm_media_copy_done`, `{copied, failed, skipped, remaining}`) is written. `remaining` counts the rows the batch would pick on
**any** host (a crm number, the body only one chat-media link) still without a copy and never tried: a link on
another host than `crm_media_host` is never picked by the batch. Only a whole round the storage did not answer is
an outage; a file that never answers while others do counts its attempts like any failure, and a row still
unanswered after 30 outage rounds (about half an hour) counts one attempt, so the last file that never answers
cannot keep the run from ending. Message bodies are never changed and nothing is
deleted. Failed or skipped rows are listed in `crm_media_copy_failures` (migration
`20261028000891_crm_media_copy.sql`). The 30-day purge of cached voice notes and videos (`WaMediaRetentionJob`)
skips these copies: only rows with Meta's media id are purged, because once the CRM's storage is private our copy
is the only one.

**Owner steps.** 1) Set `crm_media_host` (only the host, no `https://`, no path). 2) Turn on «نسخ كل ملفات CRM القديم
الآن». 3) Wait for it to turn itself off (a few hundred files take well under an hour), then read the
`crm_media_copy_done` audit row. Go on only when `remaining` = 0 **and** `copied` > 0, with `failed` and `skipped`
0 or explained: `remaining` > 0 means links on another host (fix `crm_media_host` and turn the switch on again);
`copied` = 0 means nothing was copied (a wrong host). `failed` > 0 after an outage: turn the switch on again to
retry those rows. 4) **Only once the old CRM no
longer needs to show its chat history**, in the old CRM's Supabase dashboard: Storage → `chat-media` → make the
bucket private. We never change the old CRM or its storage settings: it is live and uses those links.

## Evolution driver (owner 2026-11-06: «add Evolution API as a WhatsApp driver»)

A fourth driver, `evolution`. A **number** (module mode, «الأرقام») sends through a self-hosted
[Evolution API](https://github.com/evolution-foundation/evolution-api) instance (Apache-2.0, REST + webhooks).
It is meant for a **separate secondary number**: Evolution's Baileys mode is WhatsApp Web, so it has **no 24 h
window and no templates**, but it carries a **ban risk**. Evolution can also run Meta's Cloud API (`WHATSAPP-BUSINESS`),
where Meta's rules apply unchanged. **Default off.** No number or line switches on merge. The legacy per-line selects
(`WA_PROVIDER`, `WA_CHAT_PROVIDER` in «التكاملات») never offer it (`WA_LINE_PROVIDERS`). An Evolution line exists only
as a role's default number in module mode (`env.evolution.ts` `evolutionLine`).

**Read from Evolution's source at commit `fa09d37892cdbb1d65a250155d293d92230c5b30` (v2.3.7, 2026-05-06).** The driver
relies on these points only:

| What | Evolution v2 | Where we use it |
| --- | --- | --- |
| Auth | header `apikey`: the global `AUTHENTICATION_API_KEY`, or the instance's own `token` on any `/…/:instanceName` route (`auth.guard.ts`) | every send uses the **instance token**; «افحص الاتصال» / QR fall back to the global key when the number has no token yet |
| Errors | `{status, error, response:{message}}` (`main.ts`); not on WhatsApp = 400 with `message: [{exists:false, jid}]`; unknown instance = 404 | `evolution-errors.ts` (table below) |
| Text | `POST /message/sendText/{instance}` `{number, text, quoted?:{key:{id}}}` | `sendText`; a reply quotes by message id (Evolution looks the id up in its own store; without it the text goes unquoted) |
| Media | `POST /message/sendMedia/{instance}` `{number, mediatype: image\|video\|document, media: <url>, caption?, fileName?}` | `sendDocument` (by our 7-day signed link; a sticker goes as an image) |
| Voice | `POST /message/sendWhatsAppAudio/{instance}` `{number, audio: <url>}` (re-encoded to ogg/opus, `ptt`) | `sendDocument` with kind `audio` |
| Template (Cloud only) | `POST /message/sendTemplate/{instance}` `{number, name, language, components}` (Meta's components) | `sendTemplate` on a Cloud instance |
| Send answer | the stored message: `{key:{id, remoteJid, fromMe}, status, …}`; `key.id` = WhatsApp's id (Cloud: the wamid) | the row's `wa_message_id`; a 2xx without it = `uncertain` |
| State | `GET /instance/connectionState/{instance}` → `{instance:{instanceName, state: open\|connecting\|close}}` | «افحص الاتصال», «افحص الخطوط» |
| QR | `GET /instance/connect/{instance}` → `{pairingCode, code, base64 (PNG data URL), count}`, or the state shape once open | QR panel (only a `data:image/png;base64,…` is shown) |
| Inbound media | `POST /chat/getBase64FromMediaMessage/{instance}` `{message:{key:{id}}, convertToMp4:false}` → `{base64, mimetype, …}` (Baileys reads the message from its own store) | `getMedia(id)`; Cloud needs the whole Meta message, so it answers 409 `evolution_no_media` |
| Webhook | per instance (`instance/create` `webhook` or `POST /webhook/set/{instance}`): `{url, headers, byEvents, base64, events[]}`; each POST is `{event, instance, data, date_time, sender, server_url, apikey}` with the configured **headers**; Evolution signs nothing (a `jwt_key` header becomes a Bearer JWT, unused here) | `POST /webhooks/evolution/:instance` |
| `MESSAGES_UPSERT` | `data` = `{key:{id, remoteJid, fromMe, remoteJidAlt?}, pushName, message:{conversation \| imageMessage \| videoMessage \| audioMessage \| documentMessage \| documentWithCaptionMessage \| stickerMessage \| reactionMessage …}, contextInfo?:{stanzaId}, messageType, messageTimestamp}` | inbound (below) |
| `MESSAGES_UPDATE` | `data` = `{keyId, remoteJid, fromMe, status: SERVER_ACK \| DELIVERY_ACK \| READ \| PLAYED \| ERROR}` | ticks |
| `CONNECTION_UPDATE` / `QRCODE_UPDATED` | `{state, statusReason, …}` / `{qrcode:{base64, pairingCode}}` | the number's `evolution_state` |

**Config (shared).** «التكاملات» › Evolution: `EVOLUTION_API_BASE` (plain; no credentials, query or fragment),
`EVOLUTION_INTERNAL_HOSTS` (plain, comma list of docker service names, one word each, default `evolution-api`) and
`EVOLUTION_API_KEY` (secret, Vault; the global key: admin checks, and creating a missing instance). **SSRF guard**
(`@ab/catalog` `evolutionBaseAllowed`, checked again at run time by `evolutionBaseOf` before any call): https to a
host NAME (never an IP literal), or plain http only to localhost / 127.0.0.1 / [::1] or to a host listed in
`EVOLUTION_INTERNAL_HOSTS` (so `http://evolution-api:8080` on the stack network). A private IP is never accepted;
redirects are refused. A base off the list leaves the line unconfigured (gap `EVOLUTION_API_BASE`).

**Config (per number, «الأرقام», owner 2026-11-06 «make all the evolution api options configurable»).** Migration
`20261106000700`: `provider = 'evolution'`, the **instance name in `phone_number_id`**, the engine `evolution_mode`
(`baileys` | `cloud`), `evolution_auto_sends` (default false), `evolution_config` (jsonb, zod
`evolutionConfigSchema` in `@ab/shared`, no secret) and `evolution_sync` (the last push read back). Secrets (Vault,
`wa_number:<id>:<name>`, shown as «محفوظ» only): `evolution_token` (the instance key), `evolution_cloud_token` (a
Cloud instance's Meta access token, which Evolution also uses as that instance's key) and `evolution_proxy_password`.
`evolution_config` sections, each pushed on save with Evolution's own endpoint and read back:
- `behaviour` → `/settings/set` + `/settings/find`: reject_call + msg_call, groups_ignore (default **true**),
  read_messages, read_status, sync_full_history (all default **false**). `alwaysOnline` is not an option: it is
  always pushed **false** (owner 2026-11-06: families never see the number «online»; a stored `always_online` is
  dropped on read), and a server still on `true` reads back «غير متزامن» until the next push.
- `webhook` → `/webhook/set` + `/webhook/find`: enabled (default **on**), origin and events (default MESSAGES_UPSERT,
  MESSAGES_UPDATE, SEND_MESSAGE, CONNECTION_UPDATE, QRCODE_UPDATED). **The URL is never typed** (security review: it
  receives the instance token): the server builds it on every push from the origin (`internal` = `http://ayat-lb:8080`,
  the stack's load balancer on the docker network; `public` = `API_PUBLIC_URL`, https only) and the CURRENT instance
  name (`/webhooks/evolution/<instance>`); the UI shows it read-only (`NumberEvolutionView.hook_url`). `byEvents` and
  `base64` are pinned **false** (a per-event path would 404 on our route; base64 media passes Fastify's 1 MiB body
  limit, 413): media keeps the download path. The header `x-evolution-token` is always the instance key.
- `proxy` → `/proxy/set` + `/proxy/find`: enabled, host, port, protocol (http, https, socks4, socks5), username;
  the password only ever travels in the set body, never read back or compared.
- `sending`: `link_preview` (sendText) only. **No `delay` (or `presence`) is ever sent** (owner 2026-11-06: «dont make
  the family see typing»; Evolution shows «يكتب…» for the delay): a stored `delay_ms` is dropped on read, and the
  send deadline is a fixed 20 s.
- `limits`: `gap_ms` (default 3000; there is no global gap key), `daily_cap` (default 60 sends a UTC day) and
  `error_trip` (default 3: WhatsApp ERRORs within 15 min that switch the number off, below).
- `cloud`: phone_number_id and business_id, **required on a Cloud instance** (400 `cloud_ids_needed` on save, 409
  `evolution_cloud_ids` on a push): the instance is created with them.
`PUT /admin/numbers/:id/evolution/config` saves (audited, the line config reloads), then pushes; `POST …/sync`
pushes again; `GET …/sync` only reads back. The instance is checked first with its own key; when Evolution does not
know it (404) it is created with the global key (`/instance/create`, `qrcode: false`: nothing is linked until an
admin scans the QR). Each part answers `synced`, `drift` (read back different), `failed`, `skipped` (not pushed: the
instance failed first) or `disabled` (the webhook pushed as off: no inbound); the number shows «متزامن» only when
**every part is `synced`**. A push or read-back that throws first stores `synced: false` with every part `failed`, so
an older «متزامن» never outlives it; after a save the 409 / 502 body carries `saved: true` («حُفظت الإعدادات ولم تُرسل»).
Renaming the instance (`phone_number_id`) clears `evolution_sync`. Enabling a number whose webhook part is not
`synced` is confirmed first. The instance token cannot be changed from the platform (Evolution keeps the one it was
created with): the token row says so; to change it, delete the instance in Evolution's manager and save again (it is
recreated with the global key). Admin errors: 502 `evolution_auth` (401 / 403), 502 `evolution_rejected` (any other
4xx, with Evolution's own message as `detail`), 502 `evolution_unreachable` (5xx, timeout, network). The kill switch is the number's `enabled`; the lines are
its `purpose`; automatic sends are `evolution_auto_sends`. No value is ever logged or returned. Every call goes through the runtime
HTTP client with `redirect: 'error'`: a 3xx is never followed, so the base is the only host the API ever calls.

**Errors** (`evolution-errors.ts`, first match wins): 401 / 403 → `credential: 'evolution'` (the queue is held 15 min,
uncounted, rows read `evolution_auth`); 404 or «Connection Closed» / «not connected» → the same (the instance is gone or
logged out: nothing was sent); 400 `[{exists:false}]` → 131026 (fails at once); on a **Cloud** instance only,
Meta's 131047 / re-engagement words → 131047 (`window_closed`, the window rules below; a Baileys 4xx never is); 408 / 425 / 429 → retried with backoff; any other
5xx, a timeout or a lost connection → `uncertain` (failed, **never resent**, there is no idempotency key); any other
4xx → fails at once (#100). Unsupported: the template list, submit and samples (`evolution_no_templates`: the sync
writes nothing), reactions (driver capability), `markRead` (a no-op: Evolution needs the chat jid), login codes (an
Evolution number never sends one, like the CRM).

**Templates.** Baileys has none. A template send renders the registry row as **plain text**: `body_ar` with its
values (a value is never re-expanded), the footer, then each button as a line («• تأكيد» for a quick reply, «text: link»
for a link button; the family types their answer). A document header goes as the file with that text as its caption.
The row's own checks run first (a missing value fails as 132000, like Meta). The row is flagged
`messages.sent_as_text = true`. A Cloud instance passes the WABA template through (`waba-template.ts`, Meta's
components).

**The 24 h window (#629) by capability, not by driver name** (`drivers/driver-caps.ts`: `window24h`, `reactions`,
`templateList`). An Evolution **Baileys** chat number is `windowless`: after the window a staff send (text, reply, file,
sticker, GIF, forward, teacher mode too) goes out as free text from that number, with no 409, no `awaiting_reply` hold,
no reopen template and no Kapso call, and the thread view reads `session_open: true`. A thread that does not exist yet
still answers 409. An Evolution **Cloud** number keeps Meta's rule (409 `session_closed`, like a meta chat line).
Kapso keeps its own path.

**Inbound + ticks: `POST /webhooks/evolution/:instance`** (public, `EvolutionWebhookController`).
1. The instance must be one of our evolution numbers that has a token (module mode; enabled or not), else **404** with
   no hint. A malformed name is 404 too. While module mode has no number loaded (the config read failed at boot), the
   answer is **503** instead, so Evolution re-sends the delivery rather than dropping it.
2. Auth: the `x-evolution-token` header the instance's webhook sends must equal the number's token (SHA-256 digests
   compared with `timingSafeEqual`), else **401** (debug log of the verdict only, never a value).
3. Rate limit: 1 200 authenticated deliveries a minute per instance. Every refused request (404, 401) counts against
   one shared bucket of 60, so a flood without the token can never starve the real instance (429: Evolution retries).
   Event and status names are looked up as own keys only (never `constructor` or `__proto__`).
4. The body is zod-parsed, and a body naming another instance is dropped. `MESSAGES_UPSERT` (never `fromMe`, never a
   group, broadcast or channel; a `@lid` chat uses `remoteJidAlt`) becomes Meta's message object
   (`webhook.evolution-message.ts`) and goes through the **same** `toInbound` → `InboundService.handle` as Meta's and
   Kapso's: row, line and number, lead or guardian, quick reply, reaction marker, unread, thread summary, broadcast,
   push. The media id is the Evolution message id, downloaded later through the usual wa-media path.
   `MESSAGES_UPDATE` (ours only) moves ticks through `StatusService.handle`. `CONNECTION_UPDATE` / `QRCODE_UPDATED` set
   `wa_numbers.evolution_state` / `_state_at` (an older report never overwrites a newer one).
5. **Idempotent**: a replayed message id stores nothing new (unique `wa_message_id`), and ticks are compare-and-set. A
   failed item answers 500, so Evolution re-sends it. The route is in `SKIPPED_ROUTES` (never the activity log) and
   `access-before.json` (`public`).

**Baileys safety (ban risk).**
- **Pacing, never a sleep** (field report: the old pacer slept inside the one sender loop and delayed every other
  line's rows): one Baileys number keeps at least its `limits.gap_ms` between two sends to **different** recipients.
  At claim time (`sender/pace/`) a row that must wait is moved to later (`next_attempt_at`, no attempt counted) and the
  pass goes on, so Kapso, CRM and Meta rows are never delayed. Replies in one chat are not delayed. Nothing is dropped.
  A deferral moves **every** queued row to that recipient on that number together (one conversation keeps its
  created_at order) and a recipient keeps its slot while it is ahead; every slot is a wake-up, re-armed after each
  fires, so a backlog drains one gap apart instead of waiting for the 30 s poll.
- **Daily cap**: past `limits.daily_cap` sends in a UTC day the row moves to the next UTC midnight.
- **Too many ERRORs (restriction)**: WhatsApp refuses a fresh or flagged number LATER, after Evolution accepted the
  send. Evolution's `MESSAGES_UPDATE` carries no WhatsApp code (no `messageStubParameters`), so the signal is an
  `ERROR` status on a `fromMe` update for one of OUR sends (`keyId` = the row's `wa_message_id`): that row fails
  `evolution_error`. `limits.error_trip` of them (default 3) sent within 15 min, none sent before the number was last
  enabled, switch the number **off** at once (not default, state `refused`; only an admin turns it back on), its queued
  rows fail `evolution_number_off`, and the admins' bell rings once a day. The guard is `wa_numbers.evolution_enabled_at`
  (a trigger sets it only on the off → on edge), never `updated_at`, so a state, sync or health write between the send
  and its ERROR cannot cancel it, and a replayed webhook never undoes an admin's enable. A 401 / 403 from Evolution
  stays an auth problem (`evolution_auth`, the queue held) and never switches a number off.
- **A number that cannot send**: a session row pinned to an Evolution number that is off (disabled, restricted, no
  config) fails `evolution_number_off` instead of waiting forever; removing an Evolution number fails its queued rows
  the same way. Staff resend them.
- **Staff chat only by default**: a row with no author (a job's: reminders, reports, notifications, bulk) on a Baileys
  number with `evolution_auto_sends` off is refused before any call (`automaticOff`, fails `evolution_auto_off`). An
  admin turns the number's switch on to allow it.
- The send gate (`messaging_enabled`, the kill switch), `WA_ALLOWED_RECIPIENTS` and the dedup keys apply unchanged.
- **Ban risk, in the admin hint** («numbers.evolution.banRisk»): Baileys is an unofficial WhatsApp Web connection, and
  WhatsApp may ban the number. Use it for a separate secondary number only, keep automatic notifications off, and keep
  the gap.

**Admin.** «الأرقام»: driver «Evolution», instance name, connection type, the automatic-sends switch (Baileys), the
instance token secret, «افحص الاتصال» (`GET /admin/numbers/:id/evolution/state`) and, for Baileys, the QR panel
(`GET /admin/numbers/:id/evolution/qr`). Both need `numbers.manage` and are two read calls to the instance, never a send.
Errors: 409 `not_evolution` / `evolution_not_configured`, 502 `evolution_auth` / `evolution_unreachable`. «افحص الخطوط»
on an Evolution line shows the instance and its state. Mobile shows the number's driver read-only.

**Deploy kit:** `deploy/evolution/` (`docker-compose.yml` with its own Postgres and Redis, memory limits, port bound
to 127.0.0.1; `.env.example`; README). The image is **pinned by digest** to an `evoapicloud/evolution-api:homolog`
build whose Baileys is 7.0.0-rc13 (the released 2.3.7 and 2.4.0-rc2 ship 7.0.0-rc.9 without the trusted-contact token,
so a fresh session's sends fail with 463). That build is Evolution 2.4.0, which needs a one-time license activation in
its `/manager`. The API reaches it at `http://evolution-api:8080` on the shared docker network. The kit creates no
instance. No workflow references it.

### Going live on Evolution (owner steps)

1. Run the kit on the VPS and add the Caddy site (`deploy/evolution/README.md` §1).
2. «التكاملات» › Evolution: `EVOLUTION_API_BASE` (`http://evolution-api:8080`), `EVOLUTION_INTERNAL_HOSTS`
   (`evolution-api`), `EVOLUTION_API_KEY`.
3. «الأرقام»: add the **secondary** number (never the academy's main chat number), driver Evolution, instance name,
   Baileys; save its token; keep it disabled. «إعدادات Evolution»: keep the webhook on with the internal origin
   (`http://ayat-lb:8080`: `ayat-lb` must join the `ayat-evolution` network, `deploy/evolution/README.md` §1) or pick the
   public one, keep the safe defaults, save → the API creates the instance and pushes everything («متزامن»).
4. Press **QR** and scan it with the secondary phone, then «افحص الاتصال» → «متصل».
5. Test one message to a number in `WA_ALLOWED_RECIPIENTS`, then enable the number (make it the default only on purpose).
6. To go back: disable the number or switch its driver. Nothing else changes.
