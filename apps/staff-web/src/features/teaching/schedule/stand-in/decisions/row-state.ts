import type { LeaveDecision } from '@ab/client-core';
import type { CoverRow, LeaveChoice } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { RowsContext, RowState, StandInPerson } from './decisions.types';

interface DecisionContext {
  person: StandInPerson | null;
  timeOffId: string;
}

const DECISIONS: Readonly<
  Record<LeaveChoice, (row: CoverRow, ctx: DecisionContext) => LeaveDecision | null>
> = {
  // The server refuses a stand-in while the family waits for an answer (docs/81 §5.6).
  stand_in: ({ lesson, asked_time }, { person, timeOffId }) =>
    person !== null && asked_time === null
      ? { choice: 'stand_in', input: { lesson, teacherId: person.id, timeOffId } }
      : null,
  // The move sheet books at once, so another time is never part of the save.
  move: () => null,
  cancel: ({ lesson }, { timeOffId }) => ({
    choice: 'cancel',
    input: { lesson, reason: t.hr.standIn.cancelReason, timeOffId },
  }),
  keep: ({ lesson }, { timeOffId }) => ({ choice: 'keep', input: { lesson, timeOffId } }),
};

const firstChoice = ({ proposed, asked_time }: CoverRow): LeaveChoice =>
  proposed !== null && asked_time === null ? 'stand_in' : 'move';

/** Each lesson with its choice, a proposal chosen but never sent by itself (docs/81 §5.3). */
export const rowStates = (
  rows: readonly CoverRow[],
  { drafts, timeOffId }: RowsContext,
): RowState[] =>
  rows.map((row) => {
    const draft = drafts[row.lesson.id];
    const choice = draft?.choice ?? firstChoice(row);
    const person = draft?.person ?? row.proposed;
    const decision = DECISIONS[choice](row, { person, timeOffId });
    return { row, choice, person, decision, touched: draft !== undefined };
  });
