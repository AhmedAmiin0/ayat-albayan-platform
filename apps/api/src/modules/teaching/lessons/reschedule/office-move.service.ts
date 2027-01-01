import type { LessonView } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { type Decided, LeaveDecisions } from '@/modules/teaching/lessons/store/leave-decision';
import type { RescheduleOneInput } from './one';
import { RescheduleOneService } from './reschedule-one.service';
import { StandInRule } from './stand-in';

/** One lesson moved by the office: first the rules that only the office's request meets. */
@Injectable()
export class OfficeMoveService {
  constructor(
    private readonly leaves: LeaveDecisions,
    private readonly standIns: StandInRule,
    private readonly one: RescheduleOneService,
  ) {}

  /** The new lesson, for the page of a leave with what became of the news. */
  async answered(view: LessonView, body: Decided): Promise<LessonView> {
    const [answer = view] = await this.leaves.answered([view], body);
    return answer;
  }

  /** The new lesson's id. 409 `leave_decided` comes before any reason of the pick. */
  async move(input: RescheduleOneInput): Promise<string> {
    const { lessonId, body } = input;
    const waiting = await this.leaves.assertWaiting(lessonId, body.timeOffId);
    const standIn = await this.standIns.check({ lessonId, teacherId: body.teacherId });
    return this.one.reschedule({ ...input, standIn, waiting });
  }
}
