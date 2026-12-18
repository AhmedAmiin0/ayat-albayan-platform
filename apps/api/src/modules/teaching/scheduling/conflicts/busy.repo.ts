import { OCCUPYING_LESSON_STATUSES } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import type { BusyLesson, StudentBusyLesson, UtcWindow } from '@ab/schedule';
import { readAll } from '@/common/db/read-all';
import { pgError } from '@/common/db/errors';
import type { Database } from '@ab/db';

const occupying = [...OCCUPYING_LESSON_STATUSES];

interface CourseQuery {
  subscriptionId: string;
  studentIds: readonly string[];
  span: UtcWindow;
}
type CourseRule = Database['public']['Functions']['course_rules_of']['Returns'][number];

const onOrAfter = (day: string, from: string | null): boolean => from === null || day >= from;
const before = (day: string, until: string | null): boolean => until === null || day < until;

/** A lesson of a rule that spans packages is this course's only inside [from_on, until_on). */
const inPeriod = (rule: CourseRule | undefined, day: string): boolean =>
  rule !== undefined &&
  (rule.linked || (onOrAfter(day, rule.from_on) && before(day, rule.until_on)));

/** A rule whose every future occurrence is this course's: its projection moves with it. */
const wholeRule = (rule: CourseRule | undefined): boolean =>
  rule !== undefined && (rule.linked || rule.until_on === null);

/** Occupying lessons overlapping a span, the input of findConflicts (R-SCH-04, issue B3). */
@Injectable()
export class BusyRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async teacherLessons(teacherId: string, span: UtcWindow): Promise<BusyLesson[]> {
    const rows = await readAll((from, to) =>
      this.db
        .from('lessons')
        .select('id, starts_at, ends_at')
        .eq('teacher_id', teacherId)
        .in('status', occupying)
        .lt('starts_at', span.to.toISOString())
        .gt('ends_at', span.from.toISOString())
        .order('starts_at')
        .order('id')
        .range(from, to),
    );
    return rows.map((r) => ({ id: r.id, starts_at: new Date(r.starts_at), ends_at: new Date(r.ends_at) }));
  }

  /** One row per (lesson, student) for the given students. */
  async studentLessons(studentIds: readonly string[], span: UtcWindow): Promise<StudentBusyLesson[]> {
    if (studentIds.length === 0) return [];
    const rows = await readAll((from, to) =>
      this.db
        .from('lesson_students')
        .select('student_id, lessons!inner(id, starts_at, ends_at, status)')
        .in('student_id', [...studentIds])
        .in('lessons.status', occupying)
        .lt('lessons.starts_at', span.to.toISOString())
        .gt('lessons.ends_at', span.from.toISOString())
        .order('lesson_id')
        .order('student_id')
        .range(from, to),
    );
    return rows.map((r) => ({
      id: r.lessons.id,
      student_id: r.student_id,
      starts_at: new Date(r.lessons.starts_at),
      ends_at: new Date(r.lessons.ends_at),
    }));
  }

  /**
   * A course's rules held by these students and their lessons overlapping the span: changing the
   * course days moves them, so the grids do not show them busy. course_rules_of (migration 991)
   * also covers a rule without subscription_id, whose lessons count only in [from_on, until_on).
   */
  async courseLessons(input: CourseQuery): Promise<{ ruleIds: string[]; lessonIds: string[] }> {
    if (input.studentIds.length === 0) return { ruleIds: [], lessonIds: [] };
    const rules = await this.courseRules(input.subscriptionId);
    const course = new Map(rules.map((r) => [r.rule_id, r]));
    const ids = [...course.keys()];
    const [held, lessons] = await Promise.all([
      this.heldRules(ids, input.studentIds),
      this.ruleLessons(ids, input),
    ]);
    const ofCourse = (l: { rule_id: string | null; local_date: string | null }) =>
      inPeriod(course.get(l.rule_id ?? ''), l.local_date ?? '');
    return {
      ruleIds: ids.filter((id) => held.has(id) && wholeRule(course.get(id))),
      lessonIds: lessons.filter(ofCourse).map((l) => l.id),
    };
  }

  private async courseRules(subscriptionId: string): Promise<CourseRule[]> {
    const { data, error } = await this.db.rpc('course_rules_of', { p_subscription: subscriptionId });
    if (error) throw pgError(error);
    return data;
  }

  private async heldRules(ruleIds: string[], studentIds: readonly string[]): Promise<Set<string>> {
    const { data, error } = await this.db
      .from('schedule_rule_students')
      .select('rule_id')
      .in('rule_id', ruleIds)
      .in('student_id', [...studentIds]);
    if (error) throw pgError(error);
    return new Set(data.map((r) => r.rule_id));
  }

  private ruleLessons(ruleIds: string[], input: CourseQuery) {
    return readAll((from, to) =>
      this.db
        .from('lessons')
        .select('id, rule_id, local_date, lesson_students!inner(student_id)')
        .in('rule_id', ruleIds)
        .in('lesson_students.student_id', [...input.studentIds])
        .lt('starts_at', input.span.to.toISOString())
        .gt('ends_at', input.span.from.toISOString())
        .order('id')
        .range(from, to),
    );
  }
}
