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
30-minute lesson use one hour. The free plan gives 5,000 participant minutes (about 83 hours) per
calendar month (UTC) and then refuses every new join; it does not charge.

`cloud` ignores the limit: once the free plan is spent, joins fail until the setting changes.

## 2. Rules

- A room's server is picked at its **first join** and stored in `room_servers`; every later join
  goes there, because people on two servers never meet.
- A room with people in it **never moves**. At the limit, running lessons finish on Cloud. The one
  hour between 82 and 83 is their margin: with many lessons at once, set a lower limit.
- An empty Cloud room moves to our server at its next join, two minutes after it was first opened.
- Our server is never left for Cloud in the middle of a lesson.
- The month turns on the 1st, 00:00 UTC, as LiveKit's does.

## 3. Counting

LiveKit Cloud posts `participant_joined`, `participant_left` and `room_finished` to our webhook,
signed with its own key. `CloudMeter` writes one `livekit_cloud_sessions` row per connection;
`room_server_state` adds up the month (each stay rounded up to a minute; a stay whose leave was lost
counts four hours at most).

**Without the webhook nothing is counted.** `room_server_state` calls the hours «unheard» when at
least three rooms opened on Cloud, each more than ten minutes ago, after the latest of: seven days
ago, the start of this UTC month, and the newest stay any webhook wrote. Then `auto` opens new rooms
on our own server and the API log warns, pointing here and to §4. It counts where a room first
opened (`room_servers.opened_on`), so moving a stuck room to our server does not switch it off.
It tries Cloud again at once after any webhook arrives (for example one lesson under `cloud`), on
the 1st of the month, or when those rooms are seven days old.

Hours used by another project of the same LiveKit account are not seen here, but LiveKit counts
them against the same free plan.

## 4. Setup

1. Create a project at cloud.livekit.io and an API key in it.
2. In that project's settings add the webhook `https://<API host>/livekit/webhook`, signed with that
   same API key.
3. In «التكاملات» → «الحلقات عبر LiveKit Cloud» save `LIVEKIT_CLOUD_URL`
   (`wss://….livekit.cloud`), `LIVEKIT_CLOUD_API_KEY` and `LIVEKIT_CLOUD_API_SECRET`.

`LIVEKIT_*` stay required: they are the server Cloud falls back to. Until all three Cloud keys are
set, every room opens on our own server and nothing else changes. Removing them does the same.

The API log says where each room opened: `lesson-<id> on cloud, cloud minutes this month: 312`.
