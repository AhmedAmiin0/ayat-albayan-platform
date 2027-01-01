import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe } from '@/common/db/errors';
import { readChunked } from '@/common/db/read-all';

@Injectable()
export class SameHourRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Of each of these lessons, those it took the place of at the same hour. */
  async before(lessonIds: readonly string[]): Promise<Map<string, string[]>> {
    const found = await readChunked(lessonIds, (chunk) =>
      this.db.rpc('lessons_before_at_same_hour', { p_lessons: chunk }),
    );
    const earlier = new Map<string, string[]>();
    for (const { lesson_id, earlier_id } of found)
      earlier.set(lesson_id, [...(earlier.get(lesson_id) ?? []), earlier_id]);
    return earlier;
  }

  async next(lessonId: string): Promise<string | null> {
    return maybe(await this.db.rpc('lesson_at_same_hour', { p_lesson: lessonId }));
  }
}
