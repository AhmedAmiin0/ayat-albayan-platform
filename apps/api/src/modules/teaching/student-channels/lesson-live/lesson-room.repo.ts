import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe } from '@/common/db/errors';
import type { RoomTimes } from './lesson-room.types';

const ROOM = 'id, starts_at, ends_at, room_ended_at, people:classroom_participants(role, entered_at)';

/** The lesson's times for its room cards (service role). */
@Injectable()
export class LessonRoomRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async roomTimes(lessonId: string): Promise<RoomTimes | null> {
    const data = maybe(await this.db.from('lessons').select(ROOM).eq('id', lessonId).maybeSingle());
    if (!data) return null;
    const { people, ...lesson } = data;
    const arrivals = people.flatMap((p) => (p.role === 'teacher' && p.entered_at ? [p.entered_at] : []));
    return { ...lesson, started_at: arrivals.toSorted()[0] ?? null };
  }
}
