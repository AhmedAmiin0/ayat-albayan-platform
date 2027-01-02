import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe } from '@/common/db/errors';
import { readChunked } from '@/common/db/read-all';

interface BeforeRow {
  lesson_id: string;
  earlier_id: string;
  /** False once the hour was edited after the earlier lesson, also when it is the same again. */
  hour_kept: boolean;
}

@Injectable()
export class SameHourRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Of each of these lessons, those it took the place of at the same hour. */
  before(lessonIds: readonly string[]): Promise<BeforeRow[]> {
    return readChunked(lessonIds, (chunk) =>
      this.db.rpc('lessons_before_at_same_hour', { p_lessons: chunk }),
    );
  }

  async next(lessonId: string): Promise<string | null> {
    return maybe(await this.db.rpc('lesson_at_same_hour', { p_lesson: lessonId }));
  }
}
