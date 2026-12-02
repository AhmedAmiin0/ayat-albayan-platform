# 69 · Website trial booking: a visitor books a free trial lesson from the landing site

## Why

Today every trial starts with a WhatsApp message and a salesperson finding a teacher and a time by hand. The owner wants visitors to book a free trial lesson on the landing site (`ayatalbayan` repo, TanStack Start) themselves. Two rules must hold, and the owner asked that **the API** enforce them, not the page:

1. A teacher must be free at the booked time.
2. A male teacher is never booked with a female student.

The owner also asked that one person cannot book many trials.

## Goals

- A visitor picks a time (not a teacher). Only times when at least one suitable teacher is free are offered; the API picks the teacher.
- The visitor proves they own their WhatsApp number with a 6-digit code before booking.
- The booking lands in the normal data: a lead (auto-assigned to a salesperson), a guardian, a student in `trial`, a trial lesson, the usual booking confirmation and teacher alert. Staff see it in the inbox and the calendar like a staff booking.
- The gender rule is also enforced on staff bookings (`create_booking`).

## Non-goals

- Payment. The website books only free trials. Paid package booking from the site (slot hold → Stripe → webhook confirms) is a later, separate step.
- Choosing a teacher, teacher profiles on the site, reschedule or cancel from the site (the confirmation message and WhatsApp cover that).
- «Customize your plan»: a separate feature, designed separately.

## Anti-goals (a failure even if it works)

- A visitor can book a male teacher for a female student by editing a request.
- A visitor can book with a phone they don't own, or book trial after trial.
- The gender rule ships while a male-teacher/female-student pair still exists in live data, and a makeup or renewal fails for that student later.
- The booking screen says «booked» but nothing was written, or writes half a booking.

## Approaches

Picked by the owner: **A + 1**.

- **A. Pick a time, the API picks a teacher (picked).** One place decides both rules; parents rarely know teachers by name. *B. Pick a teacher, then a time* was dropped: it needs public teacher profiles and gives the visitor a choice they can't judge.
- **1. The landing site's server calls the API (picked).** The browser only talks to the landing site; the API URL and the shared secret stay on the server. *2. The browser calls the API* was dropped: CORS on `WEB_ORIGIN` (whose first entry must stay the staff app) and a public API surface. Cost of 1, stated plainly: there is no machine-to-machine auth today, and every request arrives from the landing server's IP, so this adds a shared secret and a forwarded visitor IP (below).

## Decisions

Marked **owner** where the owner decided, **call** where it is the designer's default the owner can change.

- **owner** Free trial, no payment.
- **owner** Limits: one trial per student, at most 3 students per verified number.
- **call** Female teachers teach anyone; male teachers teach only male students. A student with no gender on file (legacy, staff-entered) is not blocked. Website bookings require the student's gender.
- **call** No override for the gender rule. Staff `override.reason` keeps bypassing clashes only.
- **call** Trial length 45 minutes (`TRIAL_DEFAULT_MINUTES`), start times on a 30-minute grid, earliest start 12 hours after server now, latest 14 days ahead.
- **call** New lead source `website` (enum migration + `LEAD_SOURCES`), not `other`, so sales can filter site leads.
- **call** A setting `website_booking_enabled` (default off) turns the public routes on, so the site can ship before the owner opens it.
- **call** The form asks who the lessons are for: «me» (guardian = the student, `contact_is_self`) or «my child» (plus the parent's name for the guardian row). Copying a child's name into the guardian row would be wrong for every parent.
- **call** For a male student the form offers «prefer a female teacher» (stored as `teacher_gender_pref`, applied as a filter on eligible teachers). A female student always gets female teachers, so she isn't asked.
- **call** Teachers whose current student count has reached `max_students` (when set) are not eligible. Nothing enforces it today, and «fewest upcoming lessons first» would still hand a trial to a full teacher.
- **call** Staff find a website booking through the leads list (source `website`, auto-assigned salesperson), the calendar and the teacher alert. It is not required to open an inbox thread: threads come only from `messages` rows, and the confirmation may be skipped.
- **owner** Website slots use the teachers' saved weekly hours even while `teachers_always_available` is on. Before `website_booking_enabled` goes on, teachers or an admin check and fill in those hours; a teacher with no rows gets no website trials.
- **owner** A male teacher with a female student «can't happen» today, so the rule is strict everywhere: `create_booking` (every path through it: trials, packages, makeups, instant lessons, trial dates) and every teacher change (`apply_lesson_changes`, course-change). No grandfathering. The migration first counts existing male-teacher/female-student pairs on live rules and upcoming lessons and fails with the list if any exist, so a wrong assumption stops the deploy instead of breaking a makeup later.

## How it fits together

```text
Browser ──► landing server fn ──(x-ab-site secret, x-ab-visitor-ip)──► API public/trial/*
                                                                         │
   1 POST code/start   {phone}                 → WhatsApp «account_code» template
   2 POST code/verify  {phone, code}           → {proof}   (landing keeps it in an HttpOnly cookie)
   3 GET  slots        {program, gender, tz}   → {server_now, starts[]}   (UTC instants)
   4 POST book         {proof, student, startsAt, tz} → {starts_at, ends_at}
```

### Trusted caller

- New env `SITE_API_SECRET` on both sides. A guard on the `public/trial` controller compares `x-ab-site` in constant time; without it the routes answer 401, so they are public only to the landing server.
- The guard reads the visitor IP from `x-ab-visitor-ip` **only** when the secret matched, and rate-limit buckets use it. Without this every visitor shares the landing server's IP and the per-IP code limits lock everyone out.
- The routes are also off unless `website_booking_enabled`.

### Phone proof

- `code/start` and `code/verify` reuse the sign-in code system the way the short-link gate does (`ShortLinkCodesAdapter`): a new purpose and subject kind `trial_booking` (migration widening both `login_codes` CHECKs, `CodePurpose`/`SubjectKind`, `PURPOSES`), subject id = uuid-shaped digest of the phone, `SignInLimits.assert` per IP and phone, `CodeIssuer.sendable()` (not `available()`, which needs `family_login_enabled`). Code TTL, attempts and per-phone send caps are the existing settings.
- `code/start` always answers 202 (no hint whether the number is known).
- `code/verify` returns a proof: the phone digest uuid signed with `signPair` plus an expiry (30 minutes). `book` takes the phone **and** the proof, recomputes the digest from the phone and rejects a mismatch, so the phone comes only from what was verified. One proof may book until it expires; the trial limits below cap what that allows.

### Slots: one function decides «offered» and «accepted»

- A pure function in `packages/schedule` (unit- and mutation-tested): input = eligible teachers with their weekly rows, occupying lessons, time off, the window, grid, duration and `server_now`; output = start instants with the free teacher ids at each.
- Eligible teachers: `active`, teaching the program, and allowed by the gender rule (female student → female teachers only).
- Data: one batched read per kind for all eligible teachers (rule 19: no await in a loop). Do not reuse `AvailabilityQuery.freeSlots`: it ignores `teachers_always_available` and steps by duration.
- `slots` returns only the instants; teacher ids never leave the API.
- `book` runs the same function for the one requested instant and rejects anything not offered (past, off-grid, outside the window, time off, wrong gender). This is what covers past starts and time off, which today are checked only in TypeScript or not at all.

### Booking

- Candidates = free teachers at that instant, fewest upcoming lessons first. For each: call the booking; on 409 `teacher_clash` (the per-teacher advisory lock in `create_booking`) try the next; none left → 409 `slot_taken` and the page refreshes the slots.
- New SQL function `book_website_trial(p)`, one transaction:
  1. advisory lock on the phone (the guardian may not exist yet);
  2. trial limits: reject `trial_limit` when the guardian already has 3 students, or `trial_already_used` when the guardian has a student with the same normalized name;
  3. `create_booking(p.booking)` with `package: 'trial'`, the lead path (`leadId`, lead `→ trial_booked`), the visitor's tz on guardian and student.
- Gender rule inside `create_booking` itself: raise P0001 `teacher_gender_mismatch` when the teacher is male and any student (existing ids or the new student) is female. Mapped to 409 in `BOOKING_RAISED`. The same check (one SQL function both call) runs wherever a lesson or course changes teacher.

### Who owns the phone

| Phone is… | Outcome |
|---|---|
| new | insert a lead (source `website`, **no** `last_inbound_at`, which would open the 24-hour free-text window), `autoAssign`, book with `newStudent` + `guardian` + `leadId` |
| a lead with no guardian | reuse the lead, same as new |
| a guardian (sibling) | reuse their lead (create one if a migrated guardian has none); SQL reuses the guardian on `phone_e164`; limits apply |
| a guardian with a same-name child | `trial_already_used`; never send `force` |
| a family's second number | `number_taken` |
| a job applicant's | rejected |
| a teacher's or staff member's | rejected |

Every rejection shows one message with the WhatsApp link; the exact reason is logged, not shown.

### Landing site (`ayatalbayan`)

- Route `/book` (ar/en via `?lang`), steps: for me / my child (+ parent name) → student (name, gender, age, program, female-teacher preference for a male student) → WhatsApp number + code → times in the visitor's tz (from `Intl`, formatted client-side; the API's `server_now` decides) → confirm → done.
- Server functions forward to the API with `SITE_API_SECRET` and the visitor IP; env `AYAT_API_URL`, `SITE_API_SECRET` (server-only, no `VITE_`).
- The done screen shows the booked time and «a confirmation will reach you on WhatsApp». It doesn't depend on that message: confirmations are skipped when the `booking_confirmation` rule is off or the send gate blocks.
- Trial CTAs (hero, FAQ, plan cards) point to `/book`; the WhatsApp link stays beside them.

## Testing

- Unit: the slots function (gender filter, weekly hours, clash at touching edges, time off, lead time, window, tz/DST), proof sign/verify, the case table.
- SQL specs (CI): `teacher_gender_mismatch` on `create_booking` (male+female rejected, female+male and null gender pass), `book_website_trial` limits and the phone lock under two concurrent calls.
- e2e (CI): the full flow against the WhatsApp stub, and a forged request (wrong gender, past slot, no proof, wrong phone for the proof) rejected.
- Landing: run locally on Node 24 and shown to the owner before any push.

## Left to the builder

Module placement (`teaching/booking/public-trial` is the obvious home), route and schema names, the program mapping from the site's three programs to `program`, the exact rate-limit numbers (start from the gate's: 60/IP, 20/IP+phone per minute, plus the code limits), and how the landing site renders the time grid.
