import { OPEN_LESSON_STATUSES } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import { readAll } from '@/common/db/read-all';
import type { TouchedAsk } from './touched-lessons.types';

const LESSON_SELECT =
  'id, starts_at, ends_at, lesson_students!inner(student:students(id, name))' as const;

/** Open lessons not started that overlap some days. Service role: callers guard. */
@Injectable()
export class TouchedLessonsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  booked({ teacherId, days, now }: TouchedAsk) {
    return readAll((from, to) =>
      this.db
        .from('lessons')
        .select(LESSON_SELECT)
        .eq('teacher_id', teacherId)
        .in('status', [...OPEN_LESSON_STATUSES])
        .gt('starts_at', now.toISOString())
        .lt('starts_at', days.to.toISOString())
        .gt('ends_at', days.from.toISOString())
        .order('starts_at')
        .order('id')
        .range(from, to),
    );
  }

  /** This teacher's lessons that a stand-in holds. */
  async givenAway({ teacherId, days, now }: TouchedAsk): Promise<number> {
    const { count, error } = await this.db
      .from('lessons')
      .select('id', { count: 'exact', head: true })
      .eq('stand_in_for', teacherId)
      .in('status', [...OPEN_LESSON_STATUSES])
      .gt('starts_at', now.toISOString())
      .lt('starts_at', days.to.toISOString())
      .gt('ends_at', days.from.toISOString());
    if (error) throw pgError(error);
    return count ?? 0;
  }
}
