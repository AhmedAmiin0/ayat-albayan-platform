import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  isLeaveLessonChange,
  type LeaveLessonChange,
  LessonEvents,
} from '@/common/infra/events/lesson-events';
import { PushService } from '@/common/push/push.service';
import { ScheduleNoticesRepo } from '@/modules/teaching/schedule-notices/schedule-notices.repo';
import type { DecidedLesson } from './stand-in.types';
import { planDecided } from './stand-in.plan';

/**
 * A stand-in at the same hour, or a lesson that stays «as usual», is told to those it concerns.
 * Both changes exist only while the leave lessons part is on.
 */
@Injectable()
export class StandInNotices implements OnModuleInit {
  constructor(
    private readonly repo: ScheduleNoticesRepo,
    private readonly push: PushService,
    private readonly events: LessonEvents,
  ) {}

  onModuleInit(): void {
    this.events.onScheduleChange(async (change) => {
      if (isLeaveLessonChange(change)) await this.tell(change);
    });
  }

  private async tell(change: LeaveLessonChange): Promise<void> {
    const decided = await this.read(change);
    const targets = decided ? planDecided(decided, new Date()) : [];
    for (const target of targets) await this.push.notifyProfiles(target);
  }

  private async read(change: LeaveLessonChange): Promise<DecidedLesson | null> {
    const lesson = await this.repo.lesson(change.lessonId);
    if (!lesson) return null;
    const first =
      change.kind === 'lesson_kept' ? null : await this.repo.teacher(change.standInFrom);
    return { change, lesson, first };
  }
}
