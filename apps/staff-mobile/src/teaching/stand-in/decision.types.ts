import type { CoverLesson } from '@ab/client-core';
import type { LeaveChoice } from '@ab/shared';

/** What the screen holds of a decision before it is saved. */
export interface DecisionDraft {
  choice: LeaveChoice;
  teacherId: string | null;
  /** The picked free slot (UTC instant). */
  startsAt: string | null;
}

export interface DecisionAsk {
  lesson: CoverLesson;
  timeOffId: string;
  draft: DecisionDraft;
}
