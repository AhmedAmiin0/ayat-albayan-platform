import type { TeacherJoinTarget } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { firstOrigin } from '@/common/http/public-origin';
import { loadEnv } from '@/config/env/env';
import { LessonLinksRepo } from '@/modules/teaching/lesson-links/lesson-links.repo';
import { beforeOpening } from './early-page';
import { RoomOpeningSettings } from './room-opening.settings';
import type { AppPressAt } from './targets.types';

/** Whether our classroom lets its teacher in yet; a target elsewhere has no such hour. */
@Injectable()
export class RoomOpening {
  constructor(
    private readonly repo: LessonLinksRepo,
    private readonly settings: RoomOpeningSettings,
  ) {}

  async onTime(target: TeacherJoinTarget, at: AppPressAt): Promise<TeacherJoinTarget> {
    if (target.where !== 'classroom' || at.isTest) return target;
    const [times, win] = await Promise.all([
      this.repo.roomTimes(target.lesson_id),
      this.settings.read(),
    ]);
    const origin = firstOrigin(loadEnv().WEB_ORIGIN);
    return times ? beforeOpening(target, { times, win, origin, now: at.now }) : target;
  }
}
