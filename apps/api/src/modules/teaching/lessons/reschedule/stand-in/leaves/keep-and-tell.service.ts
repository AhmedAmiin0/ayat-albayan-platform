import { Injectable } from '@nestjs/common';
import { LessonEvents, type ScheduleChange } from '@/common/infra/events/lesson-events';
import { KeepInLeave } from './keep-in-leave.service';
import { LeavesRepo } from './leaves.repo';
import type { KeepInput } from './leaves.types';

const answered = ({ lessonId, timeOffId, actorId }: KeepInput): ScheduleChange => ({
  kind: 'lesson_kept',
  lessonId,
  timeOffId,
  actorId,
  answeredAt: new Date().toISOString(),
});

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
    if (isAnswer) await this.events.scheduleChanged(answered(input));
    return isAnswer;
  }
}
