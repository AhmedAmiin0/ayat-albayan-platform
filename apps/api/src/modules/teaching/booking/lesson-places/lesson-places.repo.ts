import type { SubscriptionStatus } from '@ab/catalog';
import type { Json } from '@ab/db';
import { currentPackage } from '@ab/money';
import type { PlacePreview } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, one, type PgErrorMap, raisedAs, rows } from '@/common/db/errors';
import { conflict, notFound } from '@/common/http/errors';
import { type PlaceChange, placeChangeSchema } from './lesson-places.schemas';
import type { PlaceLesson, PlaceWrite, TargetLesson, TargetQuery } from './lesson-places.types';

/** Every refusal change_lesson_students raises (migration 20261230000110). */
const REFUSALS = [
  ...['lesson_changed', 'lesson_not_open', 'lesson_past', 'instant_lesson', 'trial_lesson'],
  ...['makeup_one_student', 'series_rule', 'no_rule', 'rule_not_active', 'course_paused'],
  ...['lesson_has_report', 'lesson_has_outcome', 'already_on_lesson', 'lesson_full'],
  ...['student_clash', 'not_on_lesson', 'last_student', 'request_reused'],
];
const PLACE_ERRORS: PgErrorMap = {
  raised: { ...raisedAs(['lesson_not_found'], notFound), ...raisedAs(REFUSALS, conflict) },
};
const LESSON =
  'id, rule_id, teacher_id, starts_at, meeting_link, rule:schedule_rules!lessons_rule_id_fkey(status)' as const;
const RUNNING: readonly SubscriptionStatus[] = ['active', 'unpaid'];

/** Service role; LessonPlaceGuard checks who asks first. */
@Injectable()
export class LessonPlacesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async lesson(id: string): Promise<PlaceLesson> {
    const read = await this.db.from('lessons').select(LESSON).eq('id', id).maybeSingle();
    const data = maybe(read);
    if (!data) throw notFound('lesson_not_found');
    const { rule, ...lesson } = data;
    return { ...lesson, running: rule?.status === 'active' };
  }

  async targets(q: TargetQuery): Promise<TargetLesson[]> {
    const args = {
      ...{ p_lesson: q.lessonId, p_student: q.studentId },
      ...{ p_scope: q.scope, p_action: q.action },
    };
    return rows(await this.db.rpc('lesson_place_targets', args));
  }

  /** The student's running package and the lessons it has left; null without one. */
  async packageOf(studentId: string): Promise<PlacePreview['package']> {
    const packages = rows(
      await this.db
        .from('subscriptions')
        .select('id, status')
        .eq('student_id', studentId)
        .order('starts_on', { ascending: false })
        .order('created_at', { ascending: false }),
    );
    const current = currentPackage(packages);
    if (!current || !RUNNING.includes(current.status)) return null;
    const balance = one(
      await this.db
        .from('v_subscription_balance')
        .select('remaining, lessons_total')
        .eq('subscription_id', current.id)
        .maybeSingle(),
    );
    return { lessons_left: balance.remaining ?? 0, lessons_total: balance.lessons_total ?? 0 };
  }

  /** The one write; a replay of the same request answers the first one's lessons. */
  async change(write: PlaceWrite): Promise<PlaceChange> {
    const p = write as unknown as Json;
    const read = await this.db.rpc('change_lesson_students', { p });
    return placeChangeSchema.parse(maybe(read, PLACE_ERRORS));
  }
}
