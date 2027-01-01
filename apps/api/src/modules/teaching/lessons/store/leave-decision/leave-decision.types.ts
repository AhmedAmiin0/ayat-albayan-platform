import type { ChangeSet } from '@/modules/teaching/scheduling/change-set';

/** What a write from the page of a leave adds to its change; empty from anywhere else. */
export type Waiting = Pick<ChangeSet, 'waiting_in_leave'>;
