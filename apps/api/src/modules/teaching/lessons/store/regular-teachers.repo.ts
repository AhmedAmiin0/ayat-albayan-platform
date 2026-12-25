import type { LessonView } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { readChunked } from '@/common/db/read-all';
import type { LessonRow } from './lesson-row';

const TEACHER = 'id, display_name_ar, display_name_en, tz' as const;

/**
 * The teachers whose lessons somebody stands in for. `lessons.stand_in_for` has no foreign key
 * (docs/81 §5.4), so LESSON_SELECT cannot embed them. Service role: callers guard.
 */
@Injectable()
export class RegularTeachersRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** By teacher id: one read for all the rows, and none when nobody stands in. */
  async of(rows: readonly LessonRow[]): Promise<ReadonlyMap<string, LessonView['teacher']>> {
    const ids = new Set(rows.flatMap((row) => row.stand_in_for ?? []));
    const found = await readChunked([...ids], (chunk) =>
      this.db.from('teachers').select(TEACHER).in('id', chunk),
    );
    return new Map(found.map((teacher) => [teacher.id, teacher]));
  }
}
