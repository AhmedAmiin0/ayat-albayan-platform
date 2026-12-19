import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, one, rows, type PgErrorMap } from '@/common/db/errors';
import { conflict } from '@/common/http/errors';
import { FAMILY_STUDENT_SELECT } from '@/common/push/family-readers';
import { foundOf, lessonOf, ringOf } from './lesson-ring.mapper';
import type {
  FoundRingRow,
  Ring,
  RingAnswerWrite,
  RingInsert,
  RingLesson,
  RingLessonRow,
  RingRow,
  RingWithLesson,
} from './lesson-ring.types';

const RING = 'id, lesson_id, student_id, direction, seq, expires_at, answer';
const TEACHER = 'teacher:teachers(profile_id, name:display_name_ar, meeting_mode)';
const STUDENT = `students(${FAMILY_STUDENT_SELECT}, code)`;
const LINK = 'link:lesson_join_links(student_id, sent_for_student_id)';
const ROOM = `participants:classroom_participants(role, user_id, entered_at, left_at, ${LINK})`;
const TIMES = 'id, starts_at, ends_at, status, room_ended_at, meeting_link, teacher_id';
// One template literal, so the query builder types the row (a `+` join reads as plain string).
const LESSON = `${TIMES}, ${TEACHER}, lesson_students(student:${STUDENT}), ${ROOM}`;
const FOUND = `${RING}, lesson:lessons(starts_at, ends_at, ${TEACHER}), student:${STUDENT}`;

/** Two rings per student and direction: a lesson's rings stay few. */
const RINGS_MAX = 200;

/** Two requests that both read the same seq: the second is the ring already going. */
const PAIR_TAKEN: PgErrorMap = {
  constraints: { lesson_rings_pair_seq_key: () => conflict('already_ringing') },
};

/** lesson_rings and the lesson it rings from (service role; LessonRingAccess decides who asks). */
@Injectable()
export class LessonRingRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The lesson with its teacher, students and room in one query. */
  async lessonForRing(id: string): Promise<RingLesson | null> {
    const row: RingLessonRow | null = maybe(
      await this.db.from('lessons').select(LESSON).eq('id', id).maybeSingle(),
    );
    return row ? lessonOf(row) : null;
  }

  /** Every ring of the lesson (lesson_rings_pair_seq_key leads with lesson_id). */
  async ringsOf(lessonId: string): Promise<Ring[]> {
    const data: RingRow[] = rows(
      await this.db
        .from('lesson_rings')
        .select(RING)
        .eq('lesson_id', lessonId)
        .order('seq')
        .range(0, RINGS_MAX - 1),
    );
    return data.map(ringOf);
  }

  /** expires_at comes from the database clock (now() + 30 s). */
  async insertRing(row: RingInsert): Promise<Ring> {
    const res = await this.db.from('lesson_rings').insert(row).select(RING).single();
    return ringOf(one(res, PAIR_TAKEN));
  }

  async ringById(id: string): Promise<RingWithLesson | null> {
    const row: FoundRingRow | null = maybe(
      await this.db.from('lesson_rings').select(FOUND).eq('id', id).maybeSingle(),
    );
    return row ? foundOf(row) : null;
  }

  /** Null when the ring was answered already or has stopped ringing: the answer is too late. */
  async answerRing(input: RingAnswerWrite): Promise<Ring | null> {
    const at = input.now.toISOString();
    const row: RingRow | null = maybe(
      await this.db
        .from('lesson_rings')
        .update({ answer: input.answer, answered_at: at, answered_by: input.by })
        .eq('id', input.id)
        .is('answer', null)
        .gt('expires_at', at)
        .select(RING)
        .maybeSingle(),
    );
    return row ? ringOf(row) : null;
  }
}
