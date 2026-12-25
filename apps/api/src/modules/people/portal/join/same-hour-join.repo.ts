import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { SameHourLesson } from '@/modules/teaching/lesson-links';
import { PortalJoinRepo } from './portal-join.repo';
import type { PortalJoinRow } from './portal-join.types';

/** The family's lesson to enter: the one at the same hour once the lesson asked for moved away. */
@Injectable()
export class SameHourJoinRepo extends PortalJoinRepo {
  constructor(
    @Inject(DB) db: Db,
    private readonly sameHour: SameHourLesson,
  ) {
    super(db);
  }

  override async oneOfAny(
    input: Parameters<PortalJoinRepo['oneOfAny']>[0],
  ): Promise<PortalJoinRow | null> {
    const asked = await super.oneOfAny(input);
    const next = asked && (await this.sameHour.after(asked.lesson));
    if (!next) return asked;
    return (await super.oneOfAny({ ...input, lessonId: next })) ?? asked;
  }
}
