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
30-minute lesson use one hour. The free plan gives, per calendar month (UTC), 5,000 participant
minutes (about 83 hours) **and 50 GB of data sent to participants**. Past either one it refuses every
new join; it does not charge. Two people with cameras on can spend the 50 GB first, after roughly 60
hours. We count hours only: if that happens, set a lower limit.

`cloud` ignores the limit: once the free plan is spent, joins fail until the setting changes.

## 2. Rules

- A room's server is picked at its **first join** and stored in `room_servers`; every later join
  goes there, because people on two servers never meet.
- `auto` opens a room on Cloud only when Cloud answers. If it is down, or refuses us (wrong key,
  spent plan), the room opens on our server.
- A room with people in it **never moves**. At the limit, running lessons finish on Cloud. The one
  hour between 82 and 83 is their margin: with many lessons at once, set a lower limit.
- An empty Cloud room moves to our server at a later join, except under `cloud`, when:
  - our server is wanted now (the limit, or the setting) and the room was quiet for 15 minutes: no
    token given and nobody left, so nobody holds a token they have yet to use; or
  - the person joining had a token there in the last 15 minutes and nobody got in since: Cloud does
    not work for them. It waits while someone else may still be on the device check, or left in the
    last two minutes and may be reconnecting; or
  - Cloud refuses our calls. Nobody new can join there, so this one does not wait.
- Our server is never left for Cloud in the middle of a lesson.
- The month turns on the 1st, 00:00 UTC, as LiveKit's does.

## 3. Counting

LiveKit Cloud posts `participant_joined`, `participant_left` and `room_finished` to our webhook,
signed with its own key. `CloudMeter` writes one `livekit_cloud_sessions` row per connection;
`room_server_state` adds up the month. LiveKit bills by the second; we round each stay up to a
minute, so our count runs a little ahead of theirs. A stay whose leave was lost counts four hours at
most.

**Without the webhook nothing is counted**, nobody shows as inside a lesson, and families get no
«lesson started» notification. After three rooms were given Cloud tokens and no join was heard for
ten minutes, `auto` uses our own server and the API log says «its webhook is not arriving». It tries
Cloud again when those tokens are seven days old, or at once after any webhook arrives (for example
one lesson under `cloud`).

Hours used by another project of the same LiveKit account are not seen here, but LiveKit counts
them against the same free plan.

## 4. Setup

1. Create a project at cloud.livekit.io and an API key in it.
2. In that project's settings add the webhook `https://<API host>/livekit/webhook`, signed with that
   same API key.
3. In «التكاملات» → «الحلقات عبر LiveKit Cloud» save `LIVEKIT_CLOUD_URL`
   (`wss://….livekit.cloud`), `LIVEKIT_CLOUD_API_KEY` and `LIVEKIT_CLOUD_API_SECRET`.

`LIVEKIT_*` stay required: they are the server Cloud falls back to. Until all three Cloud keys are
set, every room opens on our own server and nothing else changes.

**Removing or replacing the Cloud keys** takes effect at the next join, also for a lesson running on
Cloud: whoever joins it then lands on our server, apart from the others. Choose «خادم الأكاديمية»
first, wait until the running lessons end, then change the keys.

The API log says where each room opened: `lesson-<id> on cloud, cloud minutes this month: 312`.
