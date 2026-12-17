import type { WindowLesson } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';

const COLUMNS =
  'starts_at, ends_at, room_opened_at, people:lesson_students!inner(student:students!inner(guardian:guardians!inner(phones:guardian_phones!inner(phone_e164))))' as const;
/** A lesson that never takes place opens no window. */
const NOT_HELD = '(cancelled_by_teacher,cancelled_by_admin,rescheduled)';
/** A room opened early widens its window; none opens a day ahead. */
const AHEAD_MS = 24 * 3_600_000;
/** A teacher has a lesson or two with one family around now. */
const NEAR_MAX = 10;

/** The teacher's lessons with a student of this family number (any of its numbers) near now. */
@Injectable()
export class CallLessonsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async lessonsNear(q: { teacherId: string; phone: string; now: Date }): Promise<WindowLesson[]> {
    const res = await this.db
      .from('lessons')
      .select(COLUMNS)
      .eq('teacher_id', q.teacherId)
      .eq('people.student.guardian.phones.phone_e164', q.phone)
      .not('status', 'in', NOT_HELD)
      .gte('ends_at', q.now.toISOString())
      .lte('starts_at', new Date(q.now.getTime() + AHEAD_MS).toISOString())
      .order('starts_at')
      .limit(NEAR_MAX);
    return rows(res).map(({ starts_at, ends_at, room_opened_at }) => ({
      ...{ starts_at, ends_at, room_opened_at },
    }));
  }
}
