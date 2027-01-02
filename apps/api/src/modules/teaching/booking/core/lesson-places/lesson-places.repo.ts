import type { Json } from '@ab/db';
import type { PlacedStudentView } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, type PgErrorMap, raisedAs, rows } from '@/common/db/errors';
import { readChunked } from '@/common/db/read-all';
import { conflict, notFound } from '@/common/http/errors';
import { toPlacedStudents, toPlaceLesson } from './lesson-places.mapper';
import { aloneAt, type PlaceChange, placeChangeSchema } from './lesson-places.schemas';
import type { PlaceLesson, PlaceWrite, TargetLesson, TargetQuery } from './lesson-places.types';

/** Every refusal change_lesson_students raises (migration 20261230000110). */
const REFUSALS = [
  ...['lesson_changed', 'lesson_not_open', 'lesson_past', 'instant_lesson', 'trial_lesson'],
  ...['makeup_one_student', 'series_rule', 'no_rule', 'rule_not_active', 'course_paused'],
  ...['lesson_has_report', 'lesson_has_outcome', 'already_on_lesson', 'lesson_full'],
  ...['student_clash', 'not_on_lesson', 'request_reused', 'course_owner', 'last_of_rule'],
];
const PLACE_ERRORS: PgErrorMap = {
  raised: {
    ...raisedAs(['lesson_not_found'], notFound),
    ...raisedAs(REFUSALS, conflict),
    last_student: (e) => conflict('last_student', aloneAt(e.details)),
  },
};
const LESSON =
  'id, rule_id, teacher_id, starts_at, meeting_link, lesson_students(student_id), rule:schedule_rules!lessons_rule_id_fkey(status, sub:subscriptions(student_id))' as const;
const PLACE = 'student_id, counted, student:students(name, code)';
const PLACES =
  `lesson_students(${PLACE}), rule:schedule_rules!lessons_rule_id_fkey(schedule_rule_students(${PLACE}))` as const;

/** Service role; LessonPlaceGuard checks who asks first. */
@Injectable()
export class LessonPlacesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async lesson(id: string): Promise<PlaceLesson> {
    const read = await this.db.from('lessons').select(LESSON).eq('id', id).maybeSingle();
    const data = maybe(read);
    if (!data) throw notFound('lesson_not_found');
    return toPlaceLesson(data);
  }

  /** Everybody on the lesson or on its weekly rule. */
  async students(id: string): Promise<PlacedStudentView[]> {
    const read = await this.db.from('lessons').select(PLACES).eq('id', id).maybeSingle();
    const data = maybe(read);
    if (!data) throw notFound('lesson_not_found');
    return toPlacedStudents(data.lesson_students, data.rule?.schedule_rule_students ?? []);
  }

  async targets(q: TargetQuery): Promise<TargetLesson[]> {
    const args = {
      ...{ p_lesson: q.lessonId, p_student: q.studentId },
      ...{ p_scope: q.scope, p_action: q.action },
    };
    return rows(await this.db.rpc('lesson_place_targets', args));
  }

  /** Who teaches them, each once: a stand-in may hold one lesson of a weekly rule. */
  async teachersOf(lessonIds: readonly string[]): Promise<string[]> {
    const lessons = await readChunked(lessonIds, (chunk) =>
      this.db.from('lessons').select('teacher_id').in('id', chunk),
    );
    return [...new Set(lessons.map((l) => l.teacher_id))];
  }

  /** The one write; a replay of the same request answers the first one's lessons. */
  async change(write: PlaceWrite): Promise<PlaceChange> {
    const p = write as unknown as Json;
    const read = await this.db.rpc('change_lesson_students', { p });
    return placeChangeSchema.parse(maybe(read, PLACE_ERRORS));
  }
}
