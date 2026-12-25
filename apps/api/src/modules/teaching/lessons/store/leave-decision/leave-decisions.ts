import { Injectable } from '@nestjs/common';
import { conflict } from '@/common/http/errors';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { LeaveDecisionsRepo } from './leave-decisions.repo';

/** Of two people who decide a lesson of a leave, the second reads why (docs/81 §5.3). */
@Injectable()
export class LeaveDecisions {
  constructor(
    private readonly gate: HrPartGate,
    private readonly repo: LeaveDecisionsRepo,
  ) {}

  /**
   * 409 `leave_decided` when the lesson no longer waits for an answer in the leave the request
   * comes from. Nothing is asked without a leave (the schedule), nor while the part is off.
   */
  async assertWaiting(lessonId: string, timeOffId: string | undefined): Promise<void> {
    if (timeOffId === undefined || !(await this.gate.on('leave_lessons'))) return;
    if (!(await this.repo.waits({ lessonId, timeOffId }))) throw conflict('leave_decided');
  }
}
