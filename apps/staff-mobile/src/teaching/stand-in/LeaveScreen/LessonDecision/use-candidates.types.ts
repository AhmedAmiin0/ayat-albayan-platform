import type { Candidate } from '@/teaching/stand-in/leave-words.types';

export interface Candidates {
  /** Best first; the proposal alone until the full answer is there. */
  list: readonly Candidate[];
  /** Everybody the rule allows; null before the answer. */
  count: number | null;
  /** The full answer is on its way. */
  pending: boolean;
  failed: boolean;
  retry: () => void;
}
