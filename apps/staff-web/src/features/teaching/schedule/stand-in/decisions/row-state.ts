import type { LeaveDecision } from '@ab/client-core';
import { LEAVE_CHOICES, type CoverRow, type LeaveChoice } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { RowsContext, RowState, StandInPerson } from './decisions.types';

interface DecisionContext {
  person: StandInPerson | null;
  timeOffId: string;
}

const DECISIONS: Readonly<
  Record<LeaveChoice, (row: CoverRow, ctx: DecisionContext) => LeaveDecision | null>
> = {
  // The server refuses a stand-in while the family waits for an answer (docs/83 §5.6).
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

const AFTER_START: ReadonlySet<LeaveChoice> = new Set(['cancel', 'keep']);

/** Once its hour has come only a cancel and «as usual» are left (docs/83 §5.8). */
export const choicesOf = ({ started }: CoverRow): readonly LeaveChoice[] =>
  started ? LEAVE_CHOICES.filter((choice) => AFTER_START.has(choice)) : LEAVE_CHOICES;

const firstChoice = ({ started, proposed, asked_time }: CoverRow): LeaveChoice | null => {
  if (started) return null;
  return proposed !== null && asked_time === null ? 'stand_in' : 'move';
};

/** A proposal nobody looked at: it is sent only with «accept all» (docs/83 §5.3). */
export const isProposal = ({ touched, decision }: RowState): boolean =>
  !touched && decision !== null;

/** Each lesson with its choice; one that only comes from a proposal is not touched. */
export const rowStates = (
  rows: readonly CoverRow[],
  { drafts, timeOffId }: RowsContext,
): RowState[] =>
  rows.map((row) => {
    const draft = drafts[row.lesson.id];
    // A choice made before the hour may not be there any more.
    const choice = choicesOf(row).find((c) => c === draft?.choice) ?? firstChoice(row);
    const person = draft?.person ?? row.proposed;
    const decision = choice && DECISIONS[choice](row, { person, timeOffId });
    return { row, choice, person, decision, touched: draft !== undefined };
  });
