import { OPEN_LESSON_STATUSES } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { RULE_MARK } from '@/common/db/on-package';
import { FAMILY_STUDENT_SELECT } from '@/common/push/family-readers';
import { attendLessonOf } from './lesson-attend.mapper';
import type { AttendLesson, AttendRow } from './lesson-attend.types';

const PEOPLE =
  `teacher:teachers(profile_id, tz), lesson_students(student:students(${FAMILY_STUDENT_SELECT}))` as const;
const ROOM =
  'participants:classroom_participants(role, user_id, entered_at, left_at, link:lesson_join_links(student_id, sent_for_student_id))';
const ANSWERS =
  `${ROOM}, proposals:lesson_proposals!lesson_proposals_lesson_id_fkey(requested_by)` as const;
const LESSON =
  `id, starts_at, status, teacher_confirmed_at, time_edited_at, ${RULE_MARK}` as const;
const SELECT = `${LESSON}, ${PEOPLE}, ${ANSWERS}` as const;
/** A minute's sweep: far more than the lessons starting within the lead time. */
const LIMIT = 1000;

/** Reads of the attendance sweep (service role; PushService writes the rows). */
@Injectable()
export class LessonAttendRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Open lessons starting in (now, until], each with both sides' answers, in one query. */
  async upcoming(range: { now: Date; until: Date }): Promise<AttendLesson[]> {
    const data: AttendRow[] = rows(await this.db
      .from('lessons')
      .select(SELECT)
      .in('status', [...OPEN_LESSON_STATUSES])
      .gt('starts_at', range.now.toISOString())
      .lte('starts_at', range.until.toISOString())
      .order('starts_at')
      .limit(LIMIT));
    return data.map(attendLessonOf);
  }
}
