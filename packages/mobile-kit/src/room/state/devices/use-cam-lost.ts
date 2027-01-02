import { useEffect, useEffectEvent } from 'react';

/** Tells each time that LiveKit reconnected without one's own camera; no press answers for it. */
export function useCamLost(lost: boolean, onLost: () => void): void {
  const tell = useEffectEvent(onLost);
  useEffect(() => {
    if (lost) tell();
  }, [lost]);
}
