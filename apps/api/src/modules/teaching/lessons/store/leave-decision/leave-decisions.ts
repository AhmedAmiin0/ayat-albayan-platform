import { Injectable } from '@nestjs/common';
import { conflict } from '@/common/http/errors';
import { HrPartGate } from '@/modules/platform/hr-gate';
import type { Decided, DecidedView, Waiting } from './leave-decision.types';
import { isTold } from './told';
import { LeaveDecisionsRepo } from './leave-decisions.repo';

/** Of two people who decide a lesson of a leave, the second reads why (docs/83 §5.3). */
@Injectable()
export class LeaveDecisions {
  constructor(
    private readonly gate: HrPartGate,
    private readonly repo: LeaveDecisionsRepo,
  ) {}

  /**
   * 409 `leave_decided` when the lesson no longer waits for an answer in the leave the request
   * comes from. Nothing is asked without a leave (the schedule), nor while the part is off. What it
   * answers goes along with the write, which asks once more while it holds the lesson.
   */
  async assertWaiting(lessonId: string, timeOffId: string | undefined): Promise<Waiting> {
    if (timeOffId === undefined || !(await this.gate.on('leave_lessons'))) return {};
    if (!(await this.repo.waits({ lessonId, timeOffId }))) throw conflict('leave_decided');
    return { waiting_in_leave: { lesson_id: lessonId, time_off_id: timeOffId } };
  }

  /** The saved lessons with what became of the news, for the page of a leave only. */
  async answered<V extends DecidedView>(
    views: readonly V[],
    { timeOffId, expectedStartsAt }: Decided,
  ): Promise<(V & { told?: boolean })[]> {
    if (timeOffId === undefined || !(await this.gate.on('leave_lessons'))) return [...views];
    const before = expectedStartsAt === undefined ? [] : [expectedStartsAt];
    return views.map((view) => ({ ...view, told: isTold([view.starts_at, ...before]) }));
  }
}
