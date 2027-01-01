# 75 · Lesson-days picker: weekdays with times free every week

Owner, 2026-12-17, on the component that picks a course's lesson days: «have alot of bugs and i
dont think its a good fit». The owner chose approach C the same day and approved this design and its four
calls on 2026-12-18; three PRs build it (Order). #1565
already lets a change start before the course's first booked day, so that fix is out of scope.

## Why
| Bug today | Where | The new picker instead |
|---|---|---|
| A tap on a picked weekday moves that pick; picks 7+ days apart drop; no message | web change days: `togglePick` (`day-times.ts`), `ChangePicker.tsx` | Day toggles stop at the plan's count and say why; nothing is replaced |
| Dated slots, not weekdays; only the earliest date counts; grid columns use the viewer's day, picks the family's | `ChangePicker` grid (`use-slot-grid.ts`), web `LessonRowFields`, mobile `LessonTimesStep` | Weekday rows in the course zone, the teacher's and viewer's clocks beside each time; the start date is one field |
| Busy marks cover one week; a clash in week 3 shows only at review | `slots.service.ts` (14-day cap), `ChangeReview.tsx` | The weekly read covers the whole course: each time is free every week or busy on named dates, before the pick |
| Times typed on a native input or dial, any minute; one bad or half-filled web row clears every pick and greys Next with no reason; mobile Next stays on over a busy time | `LessonRowFields.tsx`, `TimePickerField.tsx`, `row-state.ts`, `lesson-rows-view.ts` | Times are chips from the server's grid; each day keeps its own time; Next names what is missing |
| 48 half-hour buttons a day, about 330 in the 460 px drawer; a busy slot grows a line and misaligns rows | `SlotGrid`, `SlotDay.tsx`, `LessonDrawer.tsx` | No dated grid; times grouped by part of the day, one group open |
| Admin days a week ignored (1 row, up to 7); admin packages run past lesson N | `use-lesson-rows.ts`, `booking.plan.ts` | The plan's count by default (call 4); a count-based end (call 2) |
| The change grid reads the course's own unlinked lessons as busy | `busy.repo.ts` `courseLessonIds` | Both reads skip the course through `course_rules_of`, as the change check does |
| One tab stop per slot, 40 px targets, 1.86:1 busy edge, raw `<input>` boxes | `SlotButton.tsx`, `ByDayPicker.tsx`, mobile `DayChips.tsx` | Kit checkbox and radio groups: arrow keys, 44 px, tokens only |

## Goals, non-goals, anti-goals
| | |
|---|---|
| Goals | One picker for every weekly-days flow (admin package, sales course, renewal, change days) on web and the staff app; sales see the times free in every week before they pick; nothing changed or refused silently; the output stays today's week plan (`prefillDays` → `dayTimesKeeping`), so no booking or change body changes |
| Non-goals | One-lesson moves, family ask-time, trial, makeup and edit-time keep `SlotPicker` / `WeekSlots`; lesson generation and storage stay as they are |
| Anti-goals | No dated week grid, no typed or dialled times, no client clock for «now» or today, no start-date cap in the picker, no new native dependency |

## Approaches
- **A. Day rows.** Weekday toggles, then one time per day from `GET /booking/slots`.
  Same shape on web and phone; maps 1:1 onto the week plan.
  Knows only the first week: a clash in week 3 shows after `POST check`, so sales may try twice.
- **B. Weekly grid.** Seven weekday columns × 48 times; each cell free, busy or picked.
  Easiest way to compare one time across days, but the heaviest component (336 cells).
  Does not fit the 460 px drawer, the phone needs another shape, and it still knows one week.
- **C. A's rows fed by a new read, `GET /booking/weekly-slots`. Chosen by the owner, 2026-12-17.**
  Each time shows «متاح كل أسبوع» or «محجوز في {n} أسابيع» over the course's whole span.
  Why: a clash in any week blocks sales (docs/16 decision 3); only C shows that before the pick.

## Design
```text
First lesson  [Thu 17 Dec]           from 17 Dec on (server today, course zone)
Days 3 of 3   Sat  [Sun ✓]  Mon  [Tue ✓]  Wed  [Thu ✓]  Fri
Sunday        morning  [afternoon]  evening  night
              (12:30)  (13:00 ✓ picked)  (13:30 ▲ busy in 2 weeks)  (14:00)
              ▲ 13:30 busy on Sun 27 Dec, Sun 10 Jan · teacher 12:00 · you 13:00
12 lessons: first Thu 17 Dec, last Tue 12 Jan
```
- RTL on screen. Days: a checkbox group, Saturday to Friday; past the plan's count a tap is
  refused with `courseDays.mostReached`. Times: one radio-chip group per part of the day (one tab
  stop, arrow keys); busy = ▲, the week count and its dates as text (never hover only); picked = ✓
  and «مختار». Sales: busy chips disabled with the reason; admin: selectable, reason at review.
- The lesson list shows the N dates and clashes (aria-live); `POST …/check` stays the gate before
  save. docs/07's «times are always selects» gains kit time chips (PR 2): still never typed.

### The read: `GET /booking/weekly-slots`
| Part | Shape |
|---|---|
| Routes | In `bookingRoutesAt`, beside `slots`: `/booking/weekly-slots` (`booking.write`) and `/sales/booking/weekly-slots` (`self.sales`: her students; any with `sales.renew_any`) |
| Request | `weeklySlotsQuerySchema` in `packages/shared/src/schedule/booking/weekly-slots.schemas.ts`: `teacherId`, `durationMin`, `studentIds?`, `excludeCourse?`, `stepMin?` (as `GET slots`), `tz` (`timeZone`: the course zone), `from` (local date of the first lesson), `weeks` (1–28) |
| Response | `weeklySlotsResponseSchema`: `server_now`, `from` (never before today in `tz`), `to`, `teacher_tz`, `step_min`, `days: [{ weekday 0–6, times: [{ time 'HH:MM', busy: [{ date, kinds }] }] }]`; `busy: []` = free every week; types by `z.infer` |
| Errors | 400 `validation_failed` (also `weeks` over 28); 404 `teacher_not_found`; the sales scope codes of `GET slots` |
| Client | Asks `weeks` = min(N, 28), the longest the course runs at one day a week (a change sends `lessonsTotal`); counts busy dates only up to the current picks' last lesson (`courseDates`), so adding a day needs no new read |

`WeeklySlotsService` (beside `SlotsService`) decides «now» and today on the server clock:
1. `from` = max(asked day, today in `tz`); `to` = `from` + `weeks` × 7 days.
2. One `ConflictContext.load`; `excludeCourse` through `course_rules_of` (fixes `GET slots` too).
3. Every weekday × step time on the wall clock of `tz`, dated DST-safe; past starts dropped.
4. One in-memory `findConflicts` (≈ 9,400 starts at the cap), grouped by weekday and time (R9).
5. `teachers_always_available` on: 48 half-hours a day (step 30). Off: the teacher's hours only;
   a week outside them is a busy date (`outside_availability`).

### Logic and kit components
| Where | What |
|---|---|
| `packages/schedule/src/lessons/series/week-plan.ts` (+ `week-plan.types.ts`, tests) | `toggleDay(days, weekday, most)` → `{ days, refused?: 'most' }`; `setDayTime`; `weekTimes` (each time's status, dates up to the course end); `courseDates({ groups, startsOn, lessonsTotal })` (`courseEndsOn`'s loop); `PART_OF_DAY`; `openPart`. Own input types: `@ab/schedule` may not import `@ab/shared` (rule 23) |
| `packages/client-core/src/teaching/booking/` | `weeklySlotsQuery`: one `queryOptions`, key from the booking key factory; kits never fetch |
| `packages/web-kit/src/schedule/WeekdayTimePicker/` | `DayToggles/`, `DayTimeRow/`, `LessonDates/` on kit `Checkbox`, `SegmentedControl`, `RadioChips` |
| `packages/mobile-kit/src/ui/form/picker/WeekdayTimePicker/` | The same split plus a `.style.ts` (tokens); `DayToggles` on `PillButton` (checkbox role); `DayTimeRow` opens a kit `Sheet` with a `LazyList`; JS only |
| Showcase (both kits) | Empty, one day, count reached, locked day, free every week, busy later, busy this week, sales blocked, admin overridable, loading, error, long Arabic, English LTR; RTL/LTR × light/dark, reduced motion, 44 px, roles and names |
| Start date (screen, not kit) | Web `Input type=date`, mobile `DatePickerField`; min = server today in the course zone (a renewal: `courseOpensOn`; until call 1 lands, never before the subscription's start); no max |

| Flow (old picker → new) | staff-web | staff-mobile |
|---|---|---|
| Admin package | `BookingWizard` → `LessonRows` | `WizardStep` → `LessonTimesStep` |
| Sales course; renewal, «تابِع بنفس الأيام» | `BookingWizard` (sales), `ContinueChoice` | `CourseWizard` |
| Change days | `ChangePicker` (drawer, profile, teacher move, sales) | `CourseChangeFlow` |
| "This and later lessons" on a course lesson | Opens change days (today it drops per-day times and the count) | The same |
| Then removed | `togglePick`, `LessonRows`; `ByDayPicker` folds into `DayToggles` | `LessonTimesStep`, the dead `SlotStep` multi branch; `DayChips` folds into `DayToggles` |

| i18n `courseDays.*` (ar + en, plurals by `counted()`) | Arabic |
|---|---|
| `title` · `startDate` · `startHint` | «أيام الحلقات ومواعيدها» · «تاريخ أول حلقة» · «من {date} فصاعدًا» |
| `mostReached` · `timeFor` | «الباقة {n} أيام في الأسبوع، احذف يومًا لتختار غيره» · «موعد يوم {day}» |
| `partOfDay.{morning,afternoon,evening,night}` | «صباحًا» · «ظهرًا» · «مساءً» · «ليلًا» |
| `status.{free,picked,busyOn,blocked}` | «متاح كل أسبوع» · «مختار» · «محجوز في {n} أسابيع» · «محجوز في بعض الأسابيع، اختر وقتًا آخر» |
| `preview.{count,clash}` | «{n} حلقات، أولها {first} وآخرها {last}» · «يتعارض مع حلقة أخرى في {date}» |
| Reused | `enums.weekday`, `lessonTimes.teacherTime`/`viewerTime`, `booking.fewerDaysNote`, `booking.courseChange.*`, `booking.error.*` |

## Owner calls (approved 2026-12-18)
1. **Start date.** The first lesson may be on any date from the server's today; the picker never
   caps it, and the course's end follows its lesson count. The server still refuses a day before
   the subscription's start (`starts_before_subscription`): PR 1 moves that start back instead
   while none of its lessons has counted. A renewal still starts after the previous course ends.
2. **Admin packages.** Admin packages end at lesson N like sales (count-based), not at a date.
   PR 1 then caps admin `POST /booking` packages at the N-th lesson and links their rules to the
   subscription; if not, they stay open-ended and the admin's read spans `booking_horizon_weeks`.
   Built: only a booking tied to the student's free subscription (one student, same size and
   length, no course from `course_rules_of`, lessons left) ends at lesson N = what remains; every
   other admin package booking stays open-ended (docs/10 §11 Admin). Call 1's move happens inside
   `create_booking` / `change_course` (migration 20261219000700), to the first lesson's day.
3. **Parts of the day.** The 48 half-hour slots are grouped into parts of the day («صباحًا»,
   «ظهرًا», «مساءً», «ليلًا») with only the group of the course's usual time open by default.
   Starts 05:00–11:59, 12:00–16:59, 17:00–21:59, 22:00–04:59 (course zone). The usual time is the
   course's on a change or renewal, else the first picked day's; else the first part with a free time.
4. **Days a week.** Days per week defaults to the plan and can be lowered to 1, as the sales course
   already does (docs/16 row 29). The admin gets the same rule.

## Tests (TDD: failing test first; PR body lists behaviour → test; changed logic ≥ 90/80 %)
| Level | Cases |
|---|---|
| Unit, `week-plan.ts` | A toggle past the count is refused and replaces nothing; the count lowers to 1; `setDayTime` keeps the other days; weekday and part of day in the course zone (Riyadh, Cairo, a DST zone, a :45 zone); busy dates only up to the course end; `courseDates` ends on `courseEndsOn`'s day; `openPart` fallbacks. Mutation: `week-plan.ts` is covered with the rest of `packages/schedule` (docs/57 §7.4) |
| API | Free every week; busy dates from a teacher lesson, a student lesson, time off; `excludeCourse` with an unlinked rule; `from` raised to server today; passed starts dropped; a DST week; always-available on and off; 29 weeks → 400 `validation_failed`; the sales scope; one context load |
| Kits | Every showcase state renders (axe on web, jest-expo + RNTL on mobile); 44 px; arrow keys in a chip group; a refused toggle announced; sales busy chips disabled with the reason, admin ones selectable |
| e2e (CI) | A sales course with a time busy in week 3: the badge shows, she picks another and books; the admin changes days over a busy time with an override reason; a renewal on the same days |

## Order (each PR body: a design review with heuristic-evaluation, design-qa-checklist and critique-brand-consistency, against the catalog tokens and docs/07)
| PR | Scope |
|---|---|
| 1 | Shared contract and route; api `WeeklySlotsService` on both bases; `excludeCourse` through `course_rules_of`; `week-plan.ts` + Stryker; `weeklySlotsQuery`; the server side of calls 1–2 once approved; docs/10 §5, docs/16 rows 29–33. Review: the read carries every status and text the screen shows |
| 2 | web-kit `WeekdayTimePicker` (tests first, showcase); staff-web flows switched; old web pieces deleted; the docs/07 time-chip line |
| 3 | mobile-kit `WeekdayTimePicker`; staff-mobile flows switched; dead `SlotStep` multi branch deleted; OTA only (JS, no native change) after PR 1 is deployed, to the staff app and the family app, which has no course-days screen and only takes the new mobile-kit |
