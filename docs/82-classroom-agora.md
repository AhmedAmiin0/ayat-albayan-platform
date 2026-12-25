# 82 — Agora as the third classroom engine

The classroom runs on LiveKit (our own server, and LiveKit Cloud: docs/80). Agora is a third
engine an admin may choose. This page is the contract between the API and the web room.

## 1. Rules

- `classroom_server` gains **`agora`**. `auto`, `cloud` and `local` behave as in docs/80.
- With `agora`, a new room opens on Agora only when all of these hold; otherwise it opens where
  `auto` would put it:
  1. the five `AGORA_*` keys are saved;
  2. the person opening the room is on a client that can run Agora (§2);
  3. this UTC month's Agora hours are under `classroom_agora_hours` (default 40, 0 = never);
  4. Agora's notifications are arriving (the «unheard» rule of docs/80 §3);
  5. Agora answers a call signed with our keys, and nobody is in this room on LiveKit already.
- A room with someone inside on Agora **stays there** when the limit is reached or the setting
  changes, so the hours can pass the limit by the lessons then running. An empty one, opened more
  than two minutes ago, is decided again at its next join by the rules above.
- Whoever is inside, a room leaves Agora for a client that cannot run it, when Agora refuses our keys
  at a join (a wrong key, the plan spent), and when the saved App ID is not the one it opened with
  (`room_servers.agora_app_id`: another project is another channel). No answer from Agora moves
  nothing.
- Agora's free plan is 10,000 standard minutes a month and HD video counts four to one: about 41
  hours of one person with cameras on, fewer when screens are shared (§7). Past it Agora suspends the
  service, so the limit is ours.
- **Phones cannot run Agora yet** (its SDK is native and needs a store build). A client that cannot
  run Agora and joins a room that is on it moves the room to LiveKit: the room's server changes, the
  Agora channel is closed for the life of its tokens, and the people inside rejoin by themselves.
  The close is tried four times in 20 seconds and again at each later join, and every page asks for
  `people` at least every two minutes, so nobody is left talking alone. A room that left Agora
  never goes back. The Quran page and the books come back by themselves; the whiteboard, the shared
  video, the right to share a screen and the open requests for it are lost for everyone.
- `LIVEKIT_*` stay required, as in docs/80 §4: without them every join answers 503, Agora or not.
- Nothing is recorded on Agora (`recording: 'off'`), and no LiveKit call is made for a room that is
  on it.
- Installed apps and old web pages send no engine header, so they never receive an Agora answer.

## 2. The join

A web client that can run Agora sends the header `x-ab-engines: agora` on every API call; only the
joins read it (staff lesson, guest link, family portal, meetings). The answer keeps its shape and
gains one optional object:

```ts
/** The room is on Agora; absent = LiveKit. `url` is '' and `token` is Agora's then. */
agora: z.object({ app_id: z.string(), uid: z.number().int(), identity: z.string(), pass: z.string() }).optional()
```

- `uid`: a random 31-bit number, new at each join (Agora's kick takes numbers only). `identity` is
  the usual `<role>-<12 hex>`, so moderation, presence and the boards keep their keys.
- `pass`: our own signed proof of this seat (room, uid, expiry; HMAC keyed from the app certificate).
  It opens the routes below and the lesson book pages, where the LiveKit token does today. It lives
  6 hours, or until another certificate is saved; after that the page ends the call and offers to
  join again.
- Token privileges: join, audio, video and data; a **guardian gets no data privilege**. They bind
  only with «Co-host authentication» on in Agora's console (§6).

| Route (public, `pass` in the body) | Answer |
|---|---|
| `POST /public/classroom/agora/people` | `{ people: [{ uid, screen_uid, identity, name, role, share_allowed, screen_kind }] }` of this room, removed people left out |
| `POST /public/classroom/agora/token` | `{ token }`, before the current one ends |
| `POST /public/classroom/agora/screen` `{ pass, kind: 'screen' \| 'board' }` | `{ token, uid }` of the seat's own screen; 403 `share_not_allowed` |

`share_allowed` is the right itself: true for the roles that may always share, and for anyone the
staff allowed. The page shows its share button from it and stops a share that lost it.

All three: 401 `pass_invalid`; 403 `removed_from_room`; 410 `lesson_ended` / `meeting_ended`; 409
`room_moved` when the room is no longer on Agora.

After the planned end of a lesson, or of a meeting that has times, `token` and `screen` serve who is
still inside as before. Who left gets a token only until the join window closes, then 410
`join_closed`, as a new join would; a cancelled or moved lesson answers `join_closed` too. A meeting
without times is open until it ends.

## 3. Feature by feature

| Feature | LiveKit | Agora |
|---|---|---|
| Name and role of each person | in the signed token | `people`, by the uid Agora vouches for |
| Mic, camera, chosen devices, speaking | SDK | SDK: camera 640 × 480, and a small picture of 320 × 240 from the fourth camera on (the third beside a shared screen) or on a weak network |
| Screen share, board as video | second track | a second client on `screen_uid`; only `screen` gives its token |
| Allow / stop someone's screen | UpdateParticipant | `share_allowed` on the seat; a stop gives the seat a new `screen_uid` and bans the old one for the token's life; one Agora did not take stays in `retired_screens`, and the next stop or a removal bans it |
| Mute someone | server mute | the API checks the right, the muter's client tells the target over data; the target checks the sender's role with `canMute` |
| Remove someone | revoke + remove | no new token for any seat they took within a token's life, left or not; then a ban (`kicking-rule`) of the uid and screen uid of each |
| End for everyone, longest duration | DeleteRoom | ban the channel for 10 s, so the lesson can be opened again; everyone's screen closes. Who comes in later with an old token closes it again and is not marked inside |
| Who is inside, attendance, rings | webhooks | notifications 103/104/107/108/102 → the same events |
| Open rooms (the longest duration) | ListRooms | seats and stays of the last day, each checked with Agora; a room is as old as its unbroken occupation: 20 s of nobody ends it, and so does our own close (`room_servers.agora_closed_at`) |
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
- a paced queue sends at most 5 KB a second, and the person's part of the channel's 30 packets:
  20 alone, else 30 divided by the people who may send (guardians may not), never under 10;
- topic `ab-room` goes first, then what is for everyone, then the answers to a late joiner. A
  message never passes an older one of its own topic, or a cleared board would come back. A newer
  answer to the same people replaces the older one that still waits;
- one seat answers who asks for the board: the teacher, else the staff seat with the lowest
  identity, and the next one at each further try; with no other staff seat, everyone sends their own
  strokes. On Agora only a guardian, who cannot ask, is sent the board unasked;
- a page asks for the board each time it connects, after 3 and 10 seconds more, and when a staff seat
  comes or goes, until it is told. It then drops the strokes the answer no longer has, unless the
  answer is `partial`: the page that sent it opened later than they were drawn, and no staff seat has
  told it the board or cleared it since. Such a page says nothing of a board it holds nothing of. A
  room on LiveKit asks and answers as it always did;
- a guardian who loses the connection for less than about 20 seconds never counts as gone, and cannot
  ask: what was drawn, cleared, opened or turned meanwhile on the whiteboard, the Quran page and the
  books is missing on their page until it changes again there or they join again;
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
`name`, `role`, `share_allowed`, `screen_kind`, `retired_screens`, `admitted_at`, `joined_at`,
`event_seq`, `event_at`, `removed_at`) and `agora_stays` (`notice_id` key, `room`, `uid`, `seconds`,
`left_at`). `agora_usage()` gives the month's minutes and «unheard». `joined_at` is Agora's own join
notification: it counts the people inside before they leave, and tells a seat that never connected.
A shared screen counts once it ends.

Agora takes 10 REST calls a second from the whole account, so bans go out 4 at a time, twice a
second, and one that is refused or gets no answer is asked again after a second. A removal bans the
seats that are inside first: only they are waited for, and only they make it fail (502). The seats
the person had left follow, and a failure there is logged.

Agora times its notifications in whole seconds and sends them in any order. `agora_event()` orders
those of one seat by their `clientSeq`: a leave and a join of the same second are stored a
millisecond apart, and an event that a newer one overtook counts its hours but changes nobody's
presence. When the hours cannot be stored the webhook answers 5xx, and Agora sends it again.

## 6. Setup

1. At console.agora.io create a project with the secured mode (App ID + certificate).
2. Turn on **Co-host authentication** in it, or token privileges are not enforced.
3. In the account's RESTful API page create a customer ID and secret.
4. In the project's Notifications add `<API address>/agora/webhook` for the RTC channel events
   101–108, and copy the secret it shows.
5. In «التكاملات» → «الحلقات عبر Agora» save `AGORA_APP_ID`, `AGORA_APP_CERTIFICATE`,
   `AGORA_CUSTOMER_ID`, `AGORA_CUSTOMER_SECRET` and `AGORA_WEBHOOK_SECRET`, all five, **before**
   running the health check of step 4: until then the webhook refuses every call. To save the keys of
   **another** project later, first choose another server in «القيم» and wait until the lessons on
   Agora end: the new keys cannot close the old project's channels, so people inside would be parted
   from those who join after the change until their page asks again.
6. If the web server sends a Content-Security-Policy with the staff or family site (its settings
   are not in this repo, docs/51), `connect-src` must allow `https:` and `wss:` to `*.agora.io` and
   `*.sd-rtn.com` on any port. A page that is not allowed joins nothing.
7. In «القيم» → «خادم الحلقات» choose «Agora أولًا», and hold one test lesson between two computers.

## 7. Not proven without an account

The web SDK's `sendStreamMessage` works but is missing from its public types. The first test lesson
must check the whiteboard, a removal, the end for everyone, and that the hours match Agora's page.

Agora bills each person by the sum of the pixels they receive: four to one up to 921,600 (HD), nine
to one up to 2,073,600, sixteen to one up to 3,686,400. Cameras alone stay in HD: three large ones or
twelve small ones. A shared screen (1600 × 900 at most) is nine to one for whoever sees it, with two
large or eight small cameras beside it, and sixteen to one with more. Our hours count the screen as
one more person at four to one, which is too little: with a screen shared all along the free plan
ends at about 35 of our hours in lessons of two, and 26 in lessons of four. Compare the hours after
a lesson with a share, and lower the limit of §1 where sharing is common.
