import type { SessionChange, SessionStep } from './session-step.types';

/** Another person signed in on this browser without a sign-out first (another tab's sign-in). */
const isSwitch = ({ event, prev, next }: SessionChange): boolean =>
  event === 'SIGNED_IN' && prev !== null && next !== prev;

const userAfter = ({ event, prev, next }: SessionChange): string | null =>
  event === 'SIGNED_OUT' ? null : (next ?? prev);

const isLoadedSession = ({ event, next }: SessionChange): boolean =>
  event === 'INITIAL_SESSION' && (next ?? '') !== '';

/** What one auth event means for this browser's push subscription. */
export function sessionStep(change: SessionChange): SessionStep {
  return {
    userId: userAfter(change),
    drop: change.event === 'SIGNED_OUT' || isSwitch(change),
    rebind: isLoadedSession(change),
  };
}
