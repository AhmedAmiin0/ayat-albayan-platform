import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events';
import { LessonRingEnder } from './lesson-ring.ender';

/** lesson_room.ended (the end for everyone, migration 20261218000250) cancels its rings. */
@Injectable()
export class LessonRingListener implements OnModuleInit {
  constructor(
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(LessonRingEnder) private readonly ender: LessonRingEnder,
  ) {}

  onModuleInit(): void {
    this.listeners.register({
      'lesson_room.ended': (e) => this.ender.lessonEnded(e.payload.lesson_id),
    });
  }
}
