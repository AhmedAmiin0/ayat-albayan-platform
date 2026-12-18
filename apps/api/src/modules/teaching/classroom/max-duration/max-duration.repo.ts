import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { readChunked } from '@/common/db/read-all';
import { withInside } from './kept-rooms';
import type { RoomLesson } from './kept-rooms.types';
import type { MeetingTimes } from './max-duration.rule';

export type OverdueMeeting = MeetingTimes & { id: string };

/** A run's ceiling: the rest waits five minutes for the next one. */
export const RUN_CAP = 200;

/** What MeetingMaxDurationJob reads (service role); it never writes a lesson. */
@Injectable()
export class MaxDurationRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Meetings neither ended nor cancelled whose start (else creation) is before `cutoff`. */
  async overdueMeetings(cutoff: Date): Promise<OverdueMeeting[]> {
    const at = cutoff.toISOString();
    const data = rows(await this.db
      .from('meetings')
      .select('id, created_at, starts_at, ends_at, cancelled_at')
      .is('ends_at', null)
      .is('cancelled_at', null)
      .or(`starts_at.lt.${at},and(starts_at.is.null,created_at.lt.${at})`)
      .order('created_at', { ascending: true })
      .limit(RUN_CAP));
    return data;
  }

  /** The lessons of due lesson rooms, each with the roles inside its room now. */
  roomLessons(ids: readonly string[]): Promise<RoomLesson[]> {
    return readRoomLessons(this.db, ids);
  }
}

const PEOPLE =
  'lesson_id, role, user_id, join_link_id, left_at, link:lesson_join_links(student_id, sent_for_student_id)';

/**
 * Lessons with everyone who reached their rooms (inside now or gone), in one batched pass. The
 * sweep reads who is inside, and so does a join after the end (join-gate.ts), so both decide on
 * the same presence; the join also needs who was inside before.
 */
export async function readRoomLessons(db: Db, ids: readonly string[]): Promise<RoomLesson[]> {
  const [lessons, people] = await Promise.all([
    readChunked(ids, (chunk) =>
      db.from('lessons').select('id, ends_at, status, room_ended_at').in('id', chunk)),
    readChunked(ids, (chunk) =>
      db
        .from('classroom_participants')
        .select(PEOPLE)
        .in('lesson_id', chunk)
        .not('entered_at', 'is', null)),
  ]);
  return withInside(lessons, people);
}
