import { useRoomHeld } from '@ab/client-core';
import type { GateStatus } from '@ab/mobile-kit';
import { useEffect } from 'react';
import { goHomeFrom } from './link-home';

/**
 * Leaves a link's screen by itself once it is done, by its own way home. Not within the effect: a
 * screen only now pushed may not be in the navigator's state yet, and a step back to the running
 * room would then close that room instead.
 */
export function useLeaveWhen(done: boolean, gate: GateStatus): void {
  useEffect(() => {
    if (!done) return undefined;
    const soon = setTimeout(goHomeFrom(gate), 0);
    return () => clearTimeout(soon);
  }, [done, gate]);
}

/**
 * While a room runs on this phone its microphone is on, so a link that opens nothing of its own
 * gives way to it at once: true while it does.
 */
export function useRoomFirst(opensNothing: boolean, gate: GateStatus): boolean {
  const back = useRoomHeld() && opensNothing;
  useLeaveWhen(back, gate);
  return back;
}
