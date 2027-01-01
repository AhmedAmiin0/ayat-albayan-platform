import { courseDaysPerWeek, courseLessonCount, type CourseLessonFact } from '@ab/shared';
import { DURATIONS, type RouteOwner as ChangeRole } from '@ab/catalog';
import { localDateOf, wallParts, type CourseChangeRequest, startOfLocalDay } from '@ab/schedule';
import { HttpStatus, Injectable } from '@nestjs/common';
import { BookingSettings } from '@/modules/teaching/booking/booking.settings';
import { CourseLessonRepo, type MovedLesson } from './course-change.lessons';
import {
  assertChange,
  assertStart,
  isNewFrom,
  planChange,
  type ChangePlan,
} from './course-change.plan';
import { unmaterialised } from './course-change.projection';
import { CourseChangeRepo, type ChangeRule, type CourseSub } from './course-change.repo';
import { courseOverlaps } from '@/modules/teaching/booking/sales/course/sales-course.rules';
import { httpError } from '@/common/http/errors';
import {
  StartBack,
  startsBackRow,
  type StartsBack,
  type StartsBackRow,
} from '@/modules/finance/subscriptions';

export interface Loaded { sub: CourseSub; active: ChangeRule[]; all: ChangeRule[] }
export type Planned = Loaded & {
  plan: ChangePlan;
  counted: number;
  moved: MovedLesson[];
  /** The subscription's start moves back to the first new lesson (StartBack, docs/75 call 1). */
  startsBack?: StartsBack;
};

/** The course zone's day of the change's first new lesson; none planned yet (ahead): startsOn. */
function firstDayOf(plan: ChangePlan, req: CourseChangeRequest, tz: string): string {
  const starts = plan.plans.flatMap((p) => p.occurrences.map((o) => o.starts_at.getTime()));
  const first = starts.reduce((a, b) => Math.min(a, b), Number.POSITIVE_INFINITY);
  return Number.isFinite(first) ? localDateOf(new Date(first), tz) : req.startsOn;
}

/**
 * A rule without subscription_id (course_rules_of, migration 991) spans packages: only its lessons
 * inside this package's period [from_on, until_on) count for this course.
 */
function inPeriod<T extends { rule_id: string | null; local_date: string | null }>(
  lessons: readonly T[],
  rules: readonly ChangeRule[],
): T[] {
  const by = new Map(rules.map((r) => [r.id, r.course]));
  return lessons.filter((l) => {
    const c = l.rule_id ? by.get(l.rule_id) : undefined;
    if (!c || c.linked) return true;
    const day = l.local_date ?? '';
    return (c.from_on === null || day >= c.from_on) && (c.until_on === null || day < c.until_on);
  });
}

/** The teacher the new rules get: the request's, else the course's (changePayload's head). */
const bookedTeacher = (
  req: { teacherId?: string },
  active: readonly ChangeRule[],
): string | undefined => req.teacherId ?? active[0]?.teacher_id;

/** A lesson an old rule will still generate before the change point: booked, chargeable. */
const PROJECTED: CourseLessonFact = { status: 'scheduled', chargeable: true, makeup: false, instant: false };

/** Another family's student has a place on a lesson that would move (R-SCH-14). */
function assertOwnLessons(moved: readonly MovedLesson[], studentId: string): void {
  const isShared = moved.some((l) => l.student_ids.some((id) => id !== studentId));
  if (isShared) throw httpError(HttpStatus.CONFLICT, 'course_unattributed');
}

/** The change point is max(start of startsOn in the course zone, now). */
@Injectable()
export class CourseChangePlanner {
  constructor(
    private readonly lessons: CourseLessonRepo,
    private readonly queries: CourseChangeRepo,
    readonly settings: BookingSettings,
    private readonly start: StartBack,
  ) {}

  /**
   * 400 starts_at_mismatch / date_in_past / starts_before_subscription (StartBack.back) /
   * no_change / days_count_mismatch / no_occurrences, 403 override_not_allowed, 409
   * custom_count_admin / course_finished / course_exists (the new days overlap another weekly
   * course of the student) / course_unattributed (a moved lesson holds another student).
   */
  async planned(
    req: CourseChangeRequest & { teacherId?: string },
    role: ChangeRole,
    loaded: Loaded,
  ): Promise<Planned> {
    const { sub, active, all } = loaded;
    const tz = active[0]?.tz ?? 'Asia/Riyadh';
    const now = new Date();
    if (wallParts(req.startsAt, tz).date !== req.startsOn) throw httpError(HttpStatus.BAD_REQUEST, 'starts_at_mismatch');
    const durationMin = DURATIONS.find((d) => d === sub.duration);
    if (durationMin === undefined) throw new Error(`subscription ${sub.id} has duration ${sub.duration}`);
    const facts = { role, perWeek: courseDaysPerWeek(sub), lessonsTotal: courseLessonCount(sub), durationMin, tz };
    assertChange(req, { ...facts, before: [] }, now);
    const teacherChanged = isNewFrom(req.teacherId, { active, day: req.startsOn });
    const teacherId = bookedTeacher(req, active);
    assertStart(req, { rules: all, teacherChanged, teacherId });
    const cutoff = new Date(Math.max(startOfLocalDay(req.startsOn, tz).getTime(), now.getTime()));
    const moved = await this.lessons.openFrom(all.map((r) => r.id), cutoff);
    assertOwnLessons(moved, sub.student_id);
    const before = await this.used({ loaded, moved, req, now });
    const horizonWeeks = (await this.settings.read()).booking_horizon_weeks;
    const plan = planChange({ req, facts: { ...facts, before }, now, horizonWeeks });
    const others = await this.queries.others(sub, all.map((r) => r.id));
    if (courseOverlaps(others, { from: req.startsOn, to: plan.endsOn })) {
      throw httpError(HttpStatus.CONFLICT, 'course_exists');
    }
    const back = await this.start.back(sub, firstDayOf(plan, req, tz));
    return { ...loaded, plan, counted: facts.lessonsTotal - plan.remaining, moved, ...back };
  }

  /** change_course moves the start back in its transaction (migration 20261219000700). */
  moving(planned: Planned): { starts_back?: StartsBackRow } {
    const back = planned.startsBack;
    if (back === undefined) return {};
    const tz = planned.active[0]?.tz ?? 'Asia/Riyadh';
    return { starts_back: startsBackRow({ subscriptionId: planned.sub.id, back, tz }) };
  }

  /** After the commit: the moved start's statuses and alerts (StartBack.recorded). */
  async moved(planned: Planned, actorId: string): Promise<void> {
    if (planned.startsBack === undefined) return;
    const done = { subscriptionId: planned.sub.id, studentId: planned.sub.student_id, actorId };
    await this.start.recorded(done);
  }

  /**
   * What the course has used (review fix 2): every lesson of the student on the course's rules, any
   * time, that is not moved (a counted lesson after the change point stays counted), plus the
   * occurrences the old active rules will still generate before the change point.
   */
  private async used(input: { loaded: Loaded; moved: readonly MovedLesson[]; req: CourseChangeRequest; now: Date }): Promise<CourseLessonFact[]> {
    const { sub, active, all } = input.loaded;
    const movedIds = new Set(input.moved.map((m) => m.id));
    const lessons = inPeriod(await this.lessons.ofCourse({ ruleIds: all.map((r) => r.id), studentId: sub.student_id }), all);
    const held = await this.lessons.held(active.map((r) => r.id));
    const projected = unmaterialised({ rules: active, held, now: input.now, startsOn: input.req.startsOn });
    return [...lessons.filter((l) => !movedIds.has(l.id)), ...Array.from({ length: projected }, () => PROJECTED)];
  }
}
