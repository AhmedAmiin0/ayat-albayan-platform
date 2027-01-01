import type { ChangeSet } from '@/modules/teaching/scheduling';

/** What a request from the page of a leave says of itself. */
export interface Decided {
  timeOffId?: string | undefined;
  /** The hour the sender saw, which is the one the lesson had. */
  expectedStartsAt?: string | undefined;
}

export interface DecidedView {
  starts_at: string;
}

/** What a write from the page of a leave adds to its change; empty from anywhere else. */
export type Waiting = Pick<ChangeSet, 'waiting_in_leave'>;
