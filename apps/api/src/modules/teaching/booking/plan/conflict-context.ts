import { Injectable } from '@nestjs/common';
import type { ConflictInput } from '@ab/schedule';
import { BusyRepo } from '@/modules/teaching/scheduling/conflicts/busy.repo';
import { AvailabilityRepo } from '@/modules/people/teachers/availability/availability.repo';
import { RuleProjectionRepo } from '@/modules/teaching/scheduling';
import { DAY_MS, type UtcRange as Range } from '@ab/time';
import { BookingSettings } from '@/modules/teaching/booking/booking.settings';

type ContextQuery = Range & {
  teacherId: string;
  studentIds: readonly string[];
  /** A lesson being edited in place (R-SCH-11): it must not count as busy against itself. */
  excludeLessonId?: string | undefined;
  /** This course's lessons move, so they are not busy. */
  excludeCourse?: string | undefined;
};
type ConflictContextRows = Omit<ConflictInput, 'proposed'>;

const NO_COURSE = { ruleIds: [], lessonIds: [] };
/** HorizonJob runs once a day; a missed run or two must not hide an occurrence. */
const JOB_SLACK_MS = 2 * DAY_MS;

/**
 * Loads what findConflicts checks against (R-SCH-04, issue B3): the teacher's bookable grid and
 * time-off, the occupying lessons of the teacher and of the students overlapping `range` (read page
 * by page, never cut at PostgREST's max_rows) and the occurrences active rules will still generate
 * past the horizon (rule-projection), as the booking check does. Used by the slot grids.
 */
@Injectable()
export class ConflictContext {
  constructor(
    private readonly availability: AvailabilityRepo,
    private readonly busy: BusyRepo,
    private readonly projection: RuleProjectionRepo,
    private readonly settings: BookingSettings,
  ) {}

  async load(q: ContextQuery): Promise<ConflictContextRows> {
    const range = { from: q.from, to: q.to };
    const [availability, timeOff, teacherLessons, studentLessons, moving] = await Promise.all([
      this.availability.bookableSlots(q.teacherId),
      this.availability.listTimeOff(q.teacherId, range),
      this.availability.listBusyLessons(q.teacherId, range),
      this.busy.studentLessons(q.studentIds, range),
      this.moving(q),
    ]);
    const skip = new Set([...moving.course.lessonIds, q.excludeLessonId]);
    const others = <T extends { id: string }>(rows: T[]) => rows.filter((l) => !skip.has(l.id));
    return {
      availability,
      timeOff: timeOff.map((t) => ({ start: new Date(t.starts_at), end: new Date(t.ends_at) })),
      teacherLessons: [...others(teacherLessons), ...moving.projected.teacher],
      studentLessons: [...others(studentLessons), ...moving.projected.students],
    };
  }

  /** The course that moves, then the projection without its rules. */
  private async moving(q: ContextQuery) {
    const span = { from: q.from, to: q.to };
    const { teacherId, studentIds } = q;
    const course = q.excludeCourse
      ? await this.busy.courseLessons({ subscriptionId: q.excludeCourse, studentIds, span })
      : NO_COURSE;
    const excludeRuleIds = course.ruleIds;
    const seatsOnly = await this.generated(span);
    const query = { teacherId, studentIds, span, excludeRuleIds, seatsOnly };
    const projected = await this.projection.busy(query);
    return { course, projected };
  }

  /**
   * Every private occurrence of the span is a lesson row already: it ends inside the horizon. A
   * group course may still collect its children, with no lesson written.
   */
  private async generated(span: Range): Promise<boolean> {
    const weeks = (await this.settings.read()).booking_horizon_weeks;
    return span.to.getTime() <= new Date().getTime() + weeks * 7 * DAY_MS - JOB_SLACK_MS;
  }
}
