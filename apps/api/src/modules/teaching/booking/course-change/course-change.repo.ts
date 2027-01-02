import type { LessonStatus, PackageSize } from '@ab/catalog';
import { type CourseTie, meetingModeOf, type TeacherMeetingMode } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import type { Contact } from '@/modules/teaching/lessons/status/confirmation-messages';
import { notFound } from '@/common/http/errors';
import type { ChangeRule, CourseRuleRef } from './course-change.rules.types';
import { maybe, pgError, rows } from '@/common/db/errors';
import { courseTie } from '@/common/rules/course-tie';

/** The subscription a course belongs to (subscriptions row). */
export type CourseSub = {
  id: string;
  student_id: string;
  package: PackageSize | null;
  duration: number;
  lessons_total: number;
  /** Taken before the platform: the course carries lessons_total − this. */
  lessons_used_before: number;
  starts_on: string;
};

export type { ChangeRule, CourseRuleRef } from './course-change.rules.types';

export type OpenCourseLesson = { id: string; status: LessonStatus };

/** An active rule of the student, for courseOverlaps (sales-course.rules.ts). */
type OtherRule = { id: string; starts_on: string; ends_on: string | null; package: PackageSize | null; subscription_id: string | null };

const OTHER_RULE_SELECT =
  'rule:schedule_rules!inner(id, starts_on, ends_on, package, status, subscription_id, sub:subscriptions(student_id))';

/** Service role; ownership is checked by CourseChange. */
@Injectable()
export class CourseChangeRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** 404 subscription_not_found. */
  async subscription(id: string): Promise<CourseSub> {
    const data = maybe(await this.db
      .from('subscriptions')
      .select('id, student_id, package, duration, lessons_total, lessons_used_before, starts_on')
      .eq('id', id)
      .maybeSingle());
    if (!data) throw notFound('subscription_not_found');
    return data;
  }

  /**
   * Every rule of the course (any status), the first one first: course_rules_of (migration 991), so
   * a student's imported, handed-over or admin-booked rule (no subscription_id) counts too.
   */
  async rules(subscriptionId: string): Promise<ChangeRule[]> {
    const refs = await this.course(subscriptionId);
    if (refs.length === 0) return [];
    const data = rows(await this.db
      .from('schedule_rules')
      .select(
        'id, status, teacher_id, tz, byday, start_time_local, duration_min, starts_on, ends_on, first_rule_id, package, meeting_link, created_from_lead_id, schedule_rule_students(student_id, student:students(meeting_link_override))',
      )
      .in('id', refs.map((r) => r.rule_id))
      .order('created_at'));
    const by = new Map(refs.map((r) => [r.rule_id, r]));
    return data.map((r) => ({ ...r, course: by.get(r.id) }));
  }

  /** Another student who shares the course (R-SCH-14): its lessons are not moved. */
  tie(subscriptionId: string): Promise<CourseTie | null> {
    return courseTie(this.db, { subscriptionId, flow: 'change' });
  }

  /** course_rules_of: how each rule of the course is attributed. */
  async course(subscriptionId: string): Promise<CourseRuleRef[]> {
    const { data, error } = await this.db.rpc('course_rules_of', { p_subscription: subscriptionId });
    if (error) throw pgError(error);
    return data;
  }

  /**
   * The student's active rules of every other course (another or no subscription_id, not one of
   * `own`: the course's own rules, course_rules_of): course_exists. Not another student's course
   * this one has a place on, nor a free place (R-SCH-13).
   */
  async others(
    sub: Pick<CourseSub, 'id' | 'student_id'>,
    own: readonly string[],
  ): Promise<OtherRule[]> {
    const data = rows(
      await this.db
        .from('schedule_rule_students')
        .select(OTHER_RULE_SELECT)
        .eq('student_id', sub.student_id)
        .eq('counted', true)
        .eq('rule.status', 'active'),
    );
    const mine = new Set(own);
    return data
      .map(({ rule: { sub: of, ...rule } }) => ({
        ...rule,
        owner: of?.student_id ?? sub.student_id,
      }))
      .filter((r) => r.owner === sub.student_id)
      .filter((r) => r.subscription_id !== sub.id && !mine.has(r.id));
  }

  /** Each student's name + guardian, for the queued confirmation (as LessonsQueries.contacts). */
  async contacts(studentIds: readonly string[]): Promise<Contact[]> {
    const data = rows(await this.db
      .from('students')
      .select('id, name, guardian:guardians(id, phone_e164, tz)')
      .in('id', [...studentIds]));
    return data;
  }

  /** The course teacher's own link (the lessons' when the rule and students have none). */
  async teacherLink(teacherId: string): Promise<string | null> {
    const data = maybe(await this.db.from('teachers').select('meeting_link').eq('id', teacherId).maybeSingle());
    return data?.meeting_link ?? null;
  }

  /** The course teacher's teachers.meeting_mode (migration 490): null = the academy default. */
  async teacherMode(teacherId: string): Promise<TeacherMeetingMode | null> {
    const data = maybe(await this.db.from('teachers').select('meeting_mode').eq('id', teacherId).maybeSingle());
    return meetingModeOf(data?.meeting_mode);
  }
}
