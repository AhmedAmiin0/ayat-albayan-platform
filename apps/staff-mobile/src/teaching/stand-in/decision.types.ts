import type { CoverRow, LeaveChoice } from '@ab/shared';

/** What the screen holds of a decision before it is saved. */
export interface DecisionDraft {
  /** null: nothing is chosen for the person once the lesson's hour has come. */
  choice: LeaveChoice | null;
  teacherId: string | null;
  /** The picked free slot (UTC instant). */
  startsAt: string | null;
}

export interface DecisionAsk {
  row: CoverRow;
  timeOffId: string;
  draft: DecisionDraft;
}
