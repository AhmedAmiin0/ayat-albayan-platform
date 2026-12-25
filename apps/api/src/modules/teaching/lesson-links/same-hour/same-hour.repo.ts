import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe } from '@/common/db/errors';

@Injectable()
export class SameHourRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async next(lessonId: string): Promise<string | null> {
    return maybe(await this.db.rpc('lesson_at_same_hour', { p_lesson: lessonId }));
  }
}
