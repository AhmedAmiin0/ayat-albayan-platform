import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import type { JoinLesson } from '@/modules/teaching/lesson-links/join-target';
import { LessonLinksRepo } from '@/modules/teaching/lesson-links/lesson-links.repo';
import { SameHourLesson } from './same-hour-lesson';

/** The lesson of a teacher's join link: the one at the same hour once its own moved away. */
@Injectable()
export class SameHourLinksRepo extends LessonLinksRepo {
  constructor(
    @Inject(DB) db: Db,
    private readonly sameHour: SameHourLesson,
  ) {
    super(db);
  }

  override async joinLesson(id: string): Promise<JoinLesson | null> {
    const linked = await super.joinLesson(id);
    const next = linked && (await this.sameHour.after(linked));
    return next ? super.joinLesson(next) : linked;
  }
}
