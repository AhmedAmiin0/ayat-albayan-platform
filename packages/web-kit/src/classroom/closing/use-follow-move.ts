import { deviceNowMs } from '@ab/client-core';
import { useEffect, useEffectEvent, useState } from 'react';

/** A second move this soon is a loop, not a move: the person decides then. */
export const MOVE_GAP_MS = 60_000;

/** Outside React: the new join mounts the whole room again. */
let movedAt = Number.NEGATIVE_INFINITY;

const movedLately = (): boolean => deviceNowMs() - movedAt <= MOVE_GAP_MS;

/** Asks once for the page's new join; false when the person must ask, or the page cannot. */
export function useFollowMove(follow: (() => void) | undefined): boolean {
  // Read once: following is itself what makes the move a recent one.
  const [follows] = useState(() => follow !== undefined && !movedLately());
  const go = useEffectEvent(() => {
    if (!follows || movedLately()) return;
    movedAt = deviceNowMs();
    follow?.();
  });
  useEffect(() => {
    go();
  }, []);
  return follows;
}
