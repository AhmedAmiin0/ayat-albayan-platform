import type { RowAnswer } from '@/features/teaching/schedule/stand-in/decisions';
import type { RowOutcome } from './LeaveLessons.types';

type Sent = Extract<RowOutcome, { state: 'saving' | 'saved' }>;

/** On its way or saved: it cannot change any more and is in no count. */
export const isSent = (outcome: RowOutcome | undefined): outcome is Sent =>
  outcome?.state === 'saving' || outcome?.state === 'saved';

export const isUnsaved = (outcome: RowOutcome | undefined): outcome is RowAnswer =>
  outcome?.state === 'failed' || outcome?.state === 'unsure';
