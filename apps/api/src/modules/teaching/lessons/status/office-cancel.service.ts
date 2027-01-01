import { Injectable } from '@nestjs/common';
import { LeaveDecisions } from '@/modules/teaching/lessons/store/leave-decision';
import { LessonCancelService } from './lesson-cancel.service';

type CancelInput = Parameters<LessonCancelService['cancel']>[0];

/** A cancel by the office: from the page of a leave, only while the lesson waits there. */
@Injectable()
export class OfficeCancelService {
  constructor(
    private readonly leaves: LeaveDecisions,
    private readonly cancels: LessonCancelService,
  ) {}

  /** Every cancelled lesson's id; 409 `leave_decided` before any other reason. */
  async cancel(input: CancelInput): Promise<string[]> {
    const waiting = await this.leaves.assertWaiting(input.lessonId, input.body.timeOffId);
    return this.cancels.cancel({ ...input, waiting });
  }
}
