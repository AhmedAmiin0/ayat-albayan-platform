import type { LeaveDecision } from '@ab/client-core';
import { LEAVE_CHOICES, type CoverRow, type LeaveChoice } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { DecisionAsk, DecisionDraft } from './decision.types';

/** What the server would refuse for this lesson as it stands (docs/81 §5.6, §5.8). */
const CLOSED: Readonly<Record<LeaveChoice, (row: CoverRow) => boolean>> = {
  stand_in: ({ started, proposed, asked_time }) =>
    started || proposed === null || asked_time !== null,
  move: ({ started }) => started,
  cancel: () => false,
  keep: () => false,
};

export const isClosed = (row: CoverRow, choice: LeaveChoice): boolean => CLOSED[choice](row);

/** A stand-in stays in sight while nobody can be one; nothing does once the hour has come. */
export const offeredChoices = (row: CoverRow): readonly LeaveChoice[] =>
  LEAVE_CHOICES.filter((choice) => !row.started || !isClosed(row, choice));

/** Whether a lesson that began took place is not for the page to guess. */
const firstChoice = (row: CoverRow): LeaveChoice | null =>
  row.started ? null : (LEAVE_CHOICES.find((choice) => !isClosed(row, choice)) ?? null);

/** The proposal is only chosen, never saved by itself; without one the lesson needs a new time. */
export const firstDraft = (row: CoverRow): DecisionDraft => ({
  choice: firstChoice(row),
  teacherId: row.proposed?.id ?? null,
  startsAt: null,
});

/** The draft for a lesson read again: a choice that closed meanwhile is held no more. */
export const openDraft = (row: CoverRow, draft: DecisionDraft): DecisionDraft =>
  draft.choice !== null && isClosed(row, draft.choice)
    ? { ...draft, choice: firstChoice(row) }
    : draft;

const READY: Readonly<Record<LeaveChoice, (ask: DecisionAsk) => LeaveDecision | null>> = {
  stand_in: ({ row: { lesson }, timeOffId, draft: { teacherId } }) =>
    teacherId === null ? null : { choice: 'stand_in', input: { lesson, teacherId, timeOffId } },
  move: ({ row: { lesson }, timeOffId, draft: { startsAt } }) =>
    startsAt === null ? null : { choice: 'move', input: { lesson, startsAt, timeOffId } },
  cancel: ({ row: { lesson }, timeOffId }) => ({
    choice: 'cancel',
    input: { lesson, reason: t.hr.standIn.cancelReason, timeOffId },
  }),
  keep: ({ row: { lesson }, timeOffId }) => ({ choice: 'keep', input: { lesson, timeOffId } }),
};

/** null while a choice, a teacher or a time is still to be made. */
export function decisionOf(ask: DecisionAsk): LeaveDecision | null {
  const { choice } = ask.draft;
  return choice === null || isClosed(ask.row, choice) ? null : READY[choice](ask);
}

/** The first open lesson, or the one after `at`, round to the ones passed over; else null. */
export function nextLesson(rows: readonly CoverRow[], at: string | null = null): string | null {
  const ids = rows.map((row) => row.lesson.id);
  const here = ids.indexOf(at ?? '');
  return [...ids.slice(here + 1), ...ids.slice(0, Math.max(here, 0))][0] ?? null;
}
