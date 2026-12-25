import type { BroadcastDetail } from '@ab/shared';
import { t } from '@ab/web-kit';

const C = t.crm.campaigns;
const LIVE: ReadonlySet<string> = new Set(['running', 'paused', 'held']);
const RESUMABLE: ReadonlySet<string> = new Set(['paused', 'held']);

/** The held notice with its reason, or null. */
export const heldText = (c: BroadcastDetail): string | null =>
  c.held_reason ? C.held.replace('{reason}', C.holdReasons[c.held_reason]) : null;

/** Why a running campaign sent nothing in the last pass, or null. */
export const waitingText = (c: BroadcastDetail): string | null =>
  c.state === 'running' && c.wait_reason ? C.waitReasons[c.wait_reason] : null;

/** Which of the person's moves the state allows. */
export const movesOf = (c: BroadcastDetail) => ({
  canResume: RESUMABLE.has(c.state),
  canPause: c.state === 'running',
  canCancel: LIVE.has(c.state),
});
