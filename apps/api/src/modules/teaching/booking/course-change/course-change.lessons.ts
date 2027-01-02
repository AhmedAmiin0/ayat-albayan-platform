import type { CourseLessonFact } from '@ab/shared';
import { OPEN_LESSON_STATUSES } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import { readAll } from '@/common/db/read-all';
import { generatedKey } from '@/modules/teaching/scheduling/rules/rule-projection';
import { toBookOf } from '@/modules/teaching/booking/core/course-count';
import { TOLD_MARK, wholeOpen } from '@/modules/teaching/lessons';
import type { LostLesson } from '@/modules/teaching/schedule-notices';
import type { OpenCourseLesson } from './course-change.repo';

export type MovedLesson = OpenCourseLesson & LostLesson & { rule_id: string | null };
/** A lesson of the course, its rule and local day (a rule without subscription_id is bounded). */
interface CourseLesson extends CourseLessonFact {
  id: string;
  starts_at: string;
  rule_id: string | null;
  local_date: string | null;
}

/** Service role; ownership is checked by CourseChange. */
@Injectable()
export class CourseLessonRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Every lesson of these rules of the student, any time and status: what the course uses (with ids). */
  async ofCourse(input: {
    ruleIds: readonly string[];
    studentId: string;
  }): Promise<CourseLesson[]> {
    const rows = await readAll((from, to) =>
      this.db
        .from('lessons')
        .select(
          'id, rule_id, local_date, starts_at, status, instant, makeup_of_id, lesson_students!inner(student_id, chargeable)',
        )
        .in('rule_id', [...input.ruleIds])
        .eq('lesson_students.student_id', input.studentId)
        .order('starts_at')
        .order('id')
        .range(from, to),
    );
    return rows.map((l) => ({
      id: l.id,
      starts_at: l.starts_at,
      rule_id: l.rule_id,
      local_date: l.local_date,
      status: l.status,
      chargeable: l.lesson_students.some((s) => s.chargeable),
      makeup: l.makeup_of_id !== null,
      instant: l.instant,
    }));
  }

  /** The lessons without a date of a student added to another course; null for everybody else. */
  toBook(of: { studentId: string; subscriptionId: string }): Promise<number | null> {
    return toBookOf(this.db, of.studentId, of.subscriptionId);
  }

  /**
   * How many lessons of the package are on another student's course (lessons_elsewhere), from
   * `startsOn` on when that is before the package's first day: the change moves the start back.
   */
  async elsewhere(subscriptionId: string, startsOn: string): Promise<number> {
    const args = { p_subscription: subscriptionId, p_from: startsOn };
    const { data, error } = await this.db.rpc('lessons_elsewhere', args);
    if (error) throw pgError(error);
    return data;
  }

  /**
   * The open lessons of these rules from `cutoff` on, earliest first: they move (rescheduled,
   * chargeable false); their teachers and starts tell who hears it (CourseChangeNotices). One that
   * holds a sent report stays, like a lesson that report closed.
   */
  async openFrom(ruleIds: readonly string[], cutoff: Date): Promise<MovedLesson[]> {
    const open = await readAll((from, to) =>
      this.db
        .from('lessons')
        .select(`id, status, rule_id, starts_at, teacher_id, stand_in_for, ${TOLD_MARK}`)
        .in('rule_id', [...ruleIds])
        .in('status', [...OPEN_LESSON_STATUSES])
        .gte('starts_at', cutoff.toISOString())
        .order('starts_at')
        .order('id')
        .range(from, to),
    );
    return wholeOpen(open);
  }

  /**
   * `${rule_id}:${local_date}` of every generated row of these rules (any status), as the generator and
   * RuleProjectionQueries key them: a date a rule already holds is never generated again.
   */
  async held(ruleIds: readonly string[]): Promise<Set<string>> {
    const rows = await readAll((from, to) =>
      this.db
        .from('lessons')
        .select('id, rule_id, local_date')
        .in('rule_id', [...ruleIds])
        .is('rescheduled_from_id', null)
        .order('id')
        .range(from, to),
    );
    return new Set(rows.flatMap((r) => (r.rule_id && r.local_date ? [generatedKey(r.rule_id, r.local_date)] : [])));
  }
}
