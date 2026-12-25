import { Injectable } from '@nestjs/common';
import { LessonEvents } from '@/common/infra/events/lesson-events';
import { KeepInLeave } from './keep-in-leave.service';
import { LeavesRepo } from './leaves.repo';
import type { KeepInput } from './leaves.types';

/** «As usual», and the lesson's teacher hears it: once, from the press that was the answer. */
@Injectable()
export class KeepAndTell extends KeepInLeave {
  constructor(
    leaves: LeavesRepo,
    private readonly events: LessonEvents,
  ) {
    super(leaves);
  }

  override async keep(input: KeepInput): Promise<boolean> {
    const isAnswer = await super.keep(input);
    const answeredAt = new Date().toISOString();
    if (isAnswer) await this.events.scheduleChanged({ kind: 'lesson_kept', ...input, answeredAt });
    return isAnswer;
  }
}
