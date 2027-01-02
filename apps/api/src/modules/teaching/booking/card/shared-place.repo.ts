import { OPEN_LESSON_STATUSES } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { toBookOf } from '@/modules/teaching/booking/core/course-count';
import { isSharedWith, toSharedCourses } from './shared-place.mapper';
import type { SharedPlaces } from './shared-place.types';

const WEEKLY =
  'rule:schedule_rules!inner(status, tz, byday, start_time_local, ends_on, package, counted_on, sub:subscriptions(student_id), places:schedule_rule_students(student_id, counted), teacher:teachers(display_name_ar))';
const AHEAD =
  'lesson:lessons!inner(id, starts_at, status, rule:schedule_rules!lessons_rule_id_fkey(package, counted_on, sub:subscriptions(student_id), places:schedule_rule_students(student_id, counted)))';
/** More open lessons than any student has ahead. */
const AHEAD_READ = 500;

/** Read only; of the other family it reads nothing but whose package the rule carries. */
@Injectable()
export class SharedPlaceRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The student's places on other students' courses; null without any. */
  async read(of: {
    studentId: string;
    subscriptionId: string | null;
  }): Promise<SharedPlaces | null> {
    const { studentId, subscriptionId } = of;
    const [courses, upcoming] = await Promise.all([
      this.courses(studentId),
      this.upcoming(studentId),
    ]);
    const toBook =
      subscriptionId === null ? null : await toBookOf(this.db, studentId, subscriptionId);
    const isNone = toBook === null && courses.length === 0 && upcoming.length === 0;
    return isNone ? null : { toBook, courses, upcoming };
  }

  private async courses(studentId: string) {
    const read = await this.db
      .from('schedule_rule_students')
      .select(WEEKLY)
      .eq('student_id', studentId)
      .in('rule.status', ['active', 'paused']);
    const rules = rows(read).map(({ rule }) => rule);
    return toSharedCourses(rules.filter(isSharedWith(studentId)), new Date());
  }

  private async upcoming(studentId: string): Promise<SharedPlaces['upcoming']> {
    const read = await this.db
      .from('lesson_students')
      .select(AHEAD)
      .eq('student_id', studentId)
      .in('lesson.status', [...OPEN_LESSON_STATUSES])
      .eq('lesson.instant', false)
      .is('lesson.makeup_of_id', null)
      .gte('lesson.starts_at', new Date().toISOString())
      .limit(AHEAD_READ);
    const isShared = isSharedWith(studentId);
    return rows(read)
      .filter(({ lesson }) => isShared(lesson.rule))
      .map(({ lesson: { id, starts_at, status } }) => ({ id, startsAt: starts_at, status }))
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  }
}
