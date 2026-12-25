# 81 — Agora as the third classroom engine

The classroom runs on LiveKit (our own server, and LiveKit Cloud: docs/80). Agora is a third
engine an admin may choose. This page is the contract between the API and the web room.

## 1. Rules

- `classroom_server` gains **`agora`**. `auto`, `cloud` and `local` behave as in docs/80.
- With `agora`, a new room opens on Agora only when all of these hold; otherwise it opens where
  `auto` would put it:
  1. the five `AGORA_*` keys are saved;
  2. the person opening the room is on a client that can run Agora (§2);
  3. this UTC month's Agora hours are under `classroom_agora_hours` (default 40, 0 = never);
  4. Agora's notifications are arriving (the «unheard» rule of docs/80 §3).
- Agora's free plan is 10,000 standard minutes a month and HD video counts four to one: about 41
  hours of one person with cameras on. Past it Agora suspends the service, so the limit is ours.
- **Phones cannot run Agora yet** (its SDK is native and needs a store build). A client that cannot
  run Agora and joins a room that is on it moves the room to LiveKit: the room's server changes, the
  Agora channel is closed for the life of its tokens, and the people inside rejoin by themselves.
  A room that left Agora never goes back.
- Nothing is recorded on Agora (`recording: 'off'`), and no LiveKit call is made for its rooms.
- Installed apps and old web pages send no engine header, so they never receive an Agora answer.

## 2. The join

A web client that can run Agora sends the header `x-ab-engines: agora` on every join (staff lesson,
guest link, family portal, meetings). The answer keeps its shape and gains one optional object:

```ts
/** The room is on Agora; absent = LiveKit. `url` is '' and `token` is Agora's then. */
agora: z.object({ app_id: z.string(), uid: z.number().int(), identity: z.string(), pass: z.string() }).optional()
```

- `uid`: a random 31-bit number, new at each join (Agora's kick takes numbers only). `identity` is
  the usual `<role>-<12 hex>`, so moderation, presence and the boards keep their keys.
- `pass`: our own signed proof of this seat (room, uid, expiry; HMAC keyed from the app certificate).
  It opens the routes below and the lesson book pages, where the LiveKit token does today.
- Token privileges: join, audio, video and data; a **guardian gets no data privilege**. They bind
  only with «Co-host authentication» on in Agora's console (§6).

| Route (public, `pass` in the body) | Answer |
|---|---|
| `POST /public/classroom/agora/people` | `{ people: [{ uid, screen_uid, identity, name, role, share_allowed, screen_kind }] }` of this room, removed people left out |
| `POST /public/classroom/agora/token` | `{ token }`, before the current one ends |
| `POST /public/classroom/agora/screen` `{ pass, kind: 'screen' \| 'board' }` | `{ token, uid }` of the seat's own screen; 403 `share_not_allowed` |

All three: 401 `pass_invalid`; 403 `removed_from_room`; 410 `lesson_ended` / `meeting_ended`; 409
`room_moved` when the room is no longer on Agora.

## 3. Feature by feature

| Feature | LiveKit | Agora |
|---|---|---|
| Name and role of each person | in the signed token | `people`, by the uid Agora vouches for |
| Mic, camera, chosen devices, speaking | SDK | SDK (camera 480p, dual stream, low-stream fallback) |
| Screen share, board as video | second track | a second client on `screen_uid`; only `screen` gives its token |
| Allow / stop someone's screen | UpdateParticipant | `share_allowed` on the seat; a stop also bans `screen_uid` |
| Mute someone | server mute | the API checks the right, the muter's client tells the target over data; the target checks the sender's role with `canMute` |
| Remove someone | revoke + remove | ban the uid and screen uid (`kicking-rule`) for the token's life; no new token |
| End for everyone, longest duration | DeleteRoom | ban the channel; everyone's screen closes |
| Who is inside, attendance, rings | webhooks | notifications 103/104/107/108/102 → the same events |
| Hours used | `livekit_cloud_sessions` | `agora_stays`, from each leave's `duration`, screens included |
| Chat, whiteboard, Quran page, books, video | data channel | data stream (§4) |
| Sound blocked by the browser | `startAudio` | `onAutoplayFailed`, then play again on the tap |
| Text chat off in a trial | client drops the topic | the same code |
| Recording | egress (off today) | none |

## 4. Messages

Agora carries 1 KB per packet, 30 packets a second in a channel and 6 KB a second per person, to
everyone in the room. The engine hides that behind `sendData` / `onData`:

- a frame is a small binary header (version, message id, part, parts, flags), the topic, the
  addressees, then the payload; a payload over 256 bytes is deflated; a message over one packet is split;
- a paced queue sends at most 20 packets and 5 KB a second; live messages go before the parts of a
  long one (a whole board for a late joiner), and order holds within each kind;
- a message with `to` reaches everyone but is dropped by all who are not named. Nothing private may
  be sent this way; today `to` only answers a late joiner;
- the sender is Agora's uid looked up in `people`, never the payload. Data from a guardian is
  dropped, and data from an unknown uid waits for one refresh of `people`, then is dropped;
- half-received messages are forgotten after 20 s, and at most 1 MB is held per sender.

Topic `ab-room` is the engine's own: `{ t: 'mute', to, source }` and `{ t: 'share', to, allow }`.
It is never handed to the room.

## 5. API layout

`apps/api/src/modules/teaching/classroom/engines/`: `room-control.port.ts` (remove, revokeAndRemove,
mute, setScreenShare, close, list), one adapter per engine, and `room-control.registry.ts`, which
picks by the room's stored server. Every service that called `LivekitApi` for a moderation or closing
call goes through it. `…/classroom/agora/`: token, pass, REST client, seats, notifications, hours.

Tables (service role only, RLS on): `agora_seats` (`uid` key, `screen_uid`, `room`, `identity`,
`name`, `role`, `share_allowed`, `screen_kind`, `admitted_at`, `removed_at`) and `agora_stays` (`notice_id`
key, `room`, `uid`, `seconds`, `left_at`). `agora_usage()` gives the month's minutes and «unheard».

## 6. Setup

1. At console.agora.io create a project with the secured mode (App ID + certificate).
2. Turn on **Co-host authentication** in it, or token privileges are not enforced.
3. In the account's RESTful API page create a customer ID and secret.
4. In the project's Notifications add `<API address>/agora/webhook` for the RTC channel events
   101–108, and copy the secret it shows.
5. In «التكاملات» → «الحلقات عبر Agora» save `AGORA_APP_ID`, `AGORA_APP_CERTIFICATE`,
   `AGORA_CUSTOMER_ID`, `AGORA_CUSTOMER_SECRET` and `AGORA_WEBHOOK_SECRET`.
6. In «القيم» → «خادم الحلقات» choose Agora, and hold one test lesson between two computers.

## 7. Not proven without an account

The web SDK's `sendStreamMessage` works but is missing from its public types. The first test lesson
must check the whiteboard, a removal, the end for everyone, and that the hours match Agora's page.
