import { LESSON_WINDOW, OPEN_LESSON_STATUSES } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import type { RoomLessonRow, StudentLessons, WindowLessonRow } from './channel-lesson.types';

const MIN_MS = 60_000;
const AHEAD = 10;
const LIVE = 20;
/** A live room is looked for among lessons that started at most this long ago. */
const LIVE_BACK_MS = 6 * 60 * MIN_MS;
const OPEN = [...OPEN_LESSON_STATUSES];
const WINDOW = 'id, starts_at, ends_at, room_opened_at, lesson_students!inner(student_id)';
const LINK = 'link:lesson_join_links(student_id, sent_for_student_id)';
const PEOPLE = `people:classroom_participants(role, user_id, join_link_id, entered_at, left_at, ${LINK})`;
const ROOM = `id, starts_at, ends_at, status, room_ended_at, ${PEOPLE}, lesson_students!inner(student_id)`;

type RoomEmbed = Omit<RoomLessonRow, 'students'> & { lesson_students: { student_id: string }[] };
const toRoom = ({ lesson_students: links, ...lesson }: RoomEmbed): RoomLessonRow => ({
  ...lesson,
  students: links.map((s) => s.student_id),
});

/** A teacher sees only their own lessons with the student; the family every teacher's. */
const byTeacher = (teacherId: string | null): Record<string, string> =>
  teacherId ? { teacher_id: teacherId } : {};

/** The lessons behind a chat's call window and running banner (service role; the service gates). */
@Injectable()
export class ChannelLessonRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Open lessons not ended for everyone that end now or later, by start. */
  async windowLessons(q: StudentLessons, now: Date): Promise<WindowLessonRow[]> {
    const data = rows(await this.db
      .from('lessons')
      .select(WINDOW)
      .eq('lesson_students.student_id', q.studentId)
      .match(byTeacher(q.teacherId))
      .in('status', OPEN)
      .is('room_ended_at', null)
      .gte('ends_at', now.toISOString())
      .order('starts_at')
      .limit(AHEAD));
    return data.map(({ id, starts_at, ends_at, room_opened_at }) => ({
      id,
      starts_at,
      ends_at,
      room_opened_at,
    }));
  }

  async liveOfStudent(q: StudentLessons, now: Date): Promise<RoomLessonRow[]> {
    const data = rows(await this.live(now)
      .eq('lesson_students.student_id', q.studentId)
      .match(byTeacher(q.teacherId))
      .order('starts_at')
      .limit(LIVE)
      .overrideTypes<RoomEmbed[], { merge: false }>());
    return data.map(toRoom);
  }

  async liveOfTeacher(teacherId: string, now: Date): Promise<RoomLessonRow[]> {
    const data = rows(await this.live(now)
      .eq('teacher_id', teacherId)
      .order('starts_at')
      .limit(LIVE)
      .overrideTypes<RoomEmbed[], { merge: false }>());
    return data.map(toRoom);
  }

  /** Open lessons whose window has opened, not ended for everyone, started within LIVE_BACK_MS. */
  private live(now: Date) {
    const opensBy = now.getTime() + LESSON_WINDOW.opensBeforeMin * MIN_MS;
    return this.db
      .from('lessons')
      .select(ROOM)
      .in('status', OPEN)
      .is('room_ended_at', null)
      .lte('starts_at', new Date(opensBy).toISOString())
      .gte('starts_at', new Date(now.getTime() - LIVE_BACK_MS).toISOString());
  }
}
