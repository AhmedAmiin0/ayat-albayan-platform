import type { LeaveDecision } from '@ab/client-core';
import type { CoverRow, CoverTeacher, LeaveChoice } from '@ab/shared';

/** Of a teacher chosen by name only the name is known; the rule's own people come whole. */
export type StandInPerson = Pick<CoverTeacher, 'id' | 'name'> & Partial<CoverTeacher>;

/** What the office changed in a row, over what the row starts with. */
export interface RowDraft {
  choice: LeaveChoice;
  person?: StandInPerson | undefined;
}
export type RowDrafts = Readonly<Record<string, RowDraft>>;

export interface RowState {
  row: CoverRow;
  choice: LeaveChoice;
  person: StandInPerson | null;
  /** null: this row has nothing to save yet. */
  decision: LeaveDecision | null;
  touched: boolean;
}

export interface RowsContext {
  drafts: RowDrafts;
  timeOffId: string;
}

export interface RowNames {
  student: string;
  when: string;
}
