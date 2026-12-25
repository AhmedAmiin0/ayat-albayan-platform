import type { WorkEnd, WorkItem } from '@/common/jobs/work/work.schemas';
import type { WorkFinish, WorkTaker } from '@/common/jobs/work/work.types';

/** What one try came to. */
export type TryOutcome =
  | WorkEnd
  | { state: 'threw'; code: string }
  /** The process must stop: the item goes back as if it had not been taken. */
  | { state: 'returned' };

/** What is stored next; `give_up` first tells the taker that no try is left. */
export type Verdict = WorkFinish | { state: 'give_up'; code: string };

/** What a verdict looks at. */
export interface VerdictFacts {
  item: Pick<WorkItem, 'tries' | 'waits' | 'first_due_at'>;
  pausesMs: readonly number[];
  /** How long the lane rests after a refusal. */
  restMs: number;
  now: Date;
  random: () => number;
}

/** Why no try is left. */
export interface GivingUp {
  code: string;
  facts: VerdictFacts;
}

export interface TurnInput {
  taker: WorkTaker;
  item: WorkItem;
  /** Aborted with WorkStopped when the process can wait no longer. */
  stopping: AbortSignal;
  restMs: number;
  now: () => Date;
  random: () => number;
}
