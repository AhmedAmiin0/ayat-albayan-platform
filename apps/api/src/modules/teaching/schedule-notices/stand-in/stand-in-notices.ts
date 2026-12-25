import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  isLeaveLessonChange,
  type LeaveLessonChange,
  LessonEvents,
  type ScheduleChange,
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
    this.events.onScheduleChange((change) => this.handle(change));
  }

  async handle(change: ScheduleChange, now = new Date()): Promise<void> {
    const decided = isLeaveLessonChange(change) ? await this.read(change) : null;
    if (!decided) return;
    for (const target of planDecided(decided, now)) await this.push.notifyProfiles(target);
  }

  private async read(change: LeaveLessonChange): Promise<DecidedLesson | null> {
    const lesson = await this.repo.lesson(change.lessonId);
    if (!lesson) return null;
    const first =
      change.kind === 'lesson_kept' ? null : await this.repo.teacher(change.standInFrom);
    return { change, lesson, first };
  }
}
