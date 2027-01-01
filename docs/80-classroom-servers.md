# 80 — Classroom servers: LiveKit Cloud first, then our own

The classroom can run on two LiveKit servers: **LiveKit Cloud** (its free plan) and the academy's
**own server** (`LIVEKIT_*`, tools/livekit/README.md). Cloud is used until its monthly hours are
nearly spent; then new rooms open on our own server.

## 1. Settings

«القيم» → «خادم الحلقات»:

| Setting | Values | Default |
|---|---|---|
| `classroom_server` | `auto` (Cloud up to the limit) · `cloud` (always) · `local` (always ours) | `auto` |
| `classroom_cloud_hours` | participant hours per month, `auto` only; 0 = never Cloud | 82 |

**An hour is one person connected for an hour**, as LiveKit bills it: a teacher and a student in a
30-minute lesson use one hour. The free plan gives 5,000 participant minutes (about 83 hours) and
50 GB of downstream data per calendar month (UTC); past either it refuses every new join. It does
not charge.

The default of 82 leaves about 80 participant minutes: less than one 45-minute lesson for two. After
the free plan ends nobody can enter a lesson on Cloud, so someone who drops cannot come back until
everyone has left it (the empty room then moves, §2). Set the limit to **82 minus about 1.5 hours
for each lesson that usually runs at the same time**: with six at once, about 73.

`cloud` ignores the limit: once the free plan is spent, joins fail until the setting changes.

## 2. Rules

- A room's server is picked at its **first join** and stored in `room_servers`; every later join
  goes there, because people on two servers never meet.
- A new room goes to Cloud only after Cloud answered a `ListParticipants` signed with its key
  (2xx, or `not_found` for a room not made yet), asked beside our own server within 5 s. A refusal
  (a wrong key, the plan spent), a 5xx, a timeout or no connection opens it on our server and the
  API log warns. Our own server not answering never pins a room to it.
- A room with people in it **never moves**. At the limit, running lessons finish on Cloud. The one
  hour between 82 and 83 is their margin: with many lessons at once, set a lower limit.
- An empty Cloud room moves to our server at its next join, two minutes after it was first opened.
  Empty means a definite answer: a 2xx with nobody, or a refusal below 500. A 5xx, a timeout or no
  connection is asked once more (5 s each); still unknown, the room moves and the log warns.
- A spent plan can split a running lesson. Cloud may then refuse the question «who is inside», and a
  refusal counts as empty: a person who drops and comes back may land on our server alone while the
  others stay on Cloud, until the close below reaches them or they rejoin. The lower limit of §1
  keeps running lessons away from this.
- A moved room is also closed on Cloud (`DeleteRoom`, best effort, never delaying the join):
  anyone still there is put out, offered a rejoin, and lands with the others.
- A token minted before a move may still open the old server (a guest's lives 15 minutes, a staff
  one up to 4 hours). When a `participant_joined` comes from a server that is not the room's
  current one, that server's room is closed. Its events still count Cloud time, but never tell who
  is inside, so they cannot mark people gone who are on the current server.
- Our server is never left for Cloud in the middle of a lesson, with one gap: a lesson that started
  on our server before the Cloud keys were saved has no stored server, and if our server does not
  answer at the next join, that join opens the room on Cloud.
- Under the limit a Cloud room is not asked again. If Cloud fails in the middle of a lesson (an
  outage, or another project of the account spending the plan), rejoins keep failing until an
  admin chooses «خادم الأكاديمية»; the empty room then moves at its next join.
- The month turns on the 1st, 00:00 UTC, as LiveKit's does.

## 3. Counting

LiveKit Cloud posts `participant_joined`, `participant_left` and `room_finished` to our webhook,
signed with its own key. `CloudMeter` writes one `livekit_cloud_sessions` row per connection;
`room_server_state` adds up the month. Each stay is rounded up to a whole minute while LiveKit bills
by the second, so the switch comes slightly early; a stay whose leave was lost counts four hours at
most.

**Without the webhook nothing is counted.** `room_server_state` calls the hours «unheard» when at
least three rooms opened on Cloud, each more than ten minutes ago, after the latest of: seven days
ago, the start of this UTC month, and a minute after the newest stay any webhook wrote (LiveKit
sends whole seconds from its own clock, so a room's first join can look older than its pin). Then `auto` opens new rooms
on our own server and the API log warns, pointing here and to §4. It counts where a room first
opened (`room_servers.opened_on`), so moving a stuck room to our server does not switch it off.
It tries Cloud again at once after any webhook arrives (for example one lesson under `cloud`), on
the 1st of the month, or when those rooms are seven days old.

Hours used by another project of the same LiveKit account are not seen here, but LiveKit counts
them against the same free plan.

## 4. Setup

1. Create a project at cloud.livekit.io and an API key in it.
2. In that project's settings add a webhook at `<API address>/livekit/webhook` (for example
   `https://api.example.com/livekit/webhook`), signed with that same API key. Without it no hours
   are counted (§3).
3. In «التكاملات» → «الحلقات عبر LiveKit Cloud» save `LIVEKIT_CLOUD_URL`
   (`wss://….livekit.cloud`), `LIVEKIT_CLOUD_API_KEY` and `LIVEKIT_CLOUD_API_SECRET`.

`LIVEKIT_*` stay required: they are the server Cloud falls back to. Until all three Cloud keys are
set, every room opens on our own server and nothing else changes.

Save the three keys while no lesson or meeting is running. Each copy of the API reads them a moment
apart, and until it has them it still opens rooms on our own server.

To change or clear the Cloud keys, first choose «خادم الأكاديمية» and wait until the lessons running
on Cloud have ended. Once the keys change, a lesson still on Cloud is split: whoever joins it next
lands on our server while the others stay on Cloud, its people can no longer be managed there
(kick, mute, close), and its webhooks are refused.

Before recording is ever switched on again, decide whether rooms on Cloud are recorded: a recording
runs on the room's server, and the free plan has 60 recording minutes a month.

The API log says where each room opened: `lesson-<id> on cloud, cloud minutes this month: 312`.
