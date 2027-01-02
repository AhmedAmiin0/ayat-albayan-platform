import type { RowAnswer } from '@/features/teaching/schedule/stand-in/decisions';
import type { RowOutcome, RowOutcomes } from './LeaveLessons.types';

type Sent = Extract<RowOutcome, { state: 'saving' | 'saved' }>;

/** On its way or saved: it cannot change any more and is in no count. */
export const isSent = (outcome: RowOutcome | undefined): outcome is Sent =>
  outcome?.state === 'saving' || outcome?.state === 'saved';

export const isUnsaved = (outcome: RowOutcome | undefined): outcome is RowAnswer =>
  outcome?.state === 'failed' || outcome?.state === 'unsure';

/**
 * What the rows of the list say: a lesson saved before this list was read, and still in it, waits
 * for an answer again (the leave grew, or the lesson moved), so its old answer is no more.
 */
export const outcomesIn = (outcomes: RowOutcomes, listAt: number): RowOutcomes =>
  Object.fromEntries(
    Object.entries(outcomes).filter(([, o]) => o.state !== 'saved' || o.listAt === listAt),
  );
