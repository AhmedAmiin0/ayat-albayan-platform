import type { LeaveDecision } from '@ab/client-core';
import type { CoverRow, LeaveChoice } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { DecisionAsk, DecisionDraft } from './decision.types';

/** The proposal is only chosen, never saved by itself; with nobody the lesson needs a new time. */
export const firstDraft = ({ proposed }: CoverRow): DecisionDraft => ({
  choice: proposed === null ? 'move' : 'stand_in',
  teacherId: proposed?.id ?? null,
  startsAt: null,
});

const READY: Readonly<Record<LeaveChoice, (ask: DecisionAsk) => LeaveDecision | null>> = {
  stand_in: ({ lesson, timeOffId, draft: { teacherId } }) =>
    teacherId === null ? null : { choice: 'stand_in', input: { lesson, teacherId, timeOffId } },
  move: ({ lesson, timeOffId, draft: { startsAt } }) =>
    startsAt === null ? null : { choice: 'move', input: { lesson, startsAt, timeOffId } },
  cancel: ({ lesson, timeOffId }) => ({
    choice: 'cancel',
    input: { lesson, reason: t.hr.standIn.cancelReason, timeOffId },
  }),
  keep: ({ lesson, timeOffId }) => ({ choice: 'keep', input: { lesson, timeOffId } }),
};

/** null while a teacher or a time is still to be chosen. */
export const decisionOf = (ask: DecisionAsk): LeaveDecision | null => READY[ask.draft.choice](ask);

/** The first open lesson, or the one after `at`, round to the ones passed over; else null. */
export function nextLesson(rows: readonly CoverRow[], at: string | null = null): string | null {
  const ids = rows.map((row) => row.lesson.id);
  const here = ids.indexOf(at ?? '');
  return [...ids.slice(here + 1), ...ids.slice(0, Math.max(here, 0))][0] ?? null;
}
