import { useEffect, useEffectEvent } from 'react';
import type { PageBack } from './use-room.types';

/**
 * While `armed`, calls `onBack` when the tab shows again or the network returns: a phone that
 * switched apps, or lost its signal, during a failed join gets one more try without a tap.
 */
export function usePageBack(armed: boolean, onBack: (why: PageBack) => void): void {
  const back = useEffectEvent(onBack);
  useEffect(() => {
    if (!armed) return;
    const online = () => back('online');
    const shown = () => {
      if (document.visibilityState === 'visible') back('visible');
    };
    window.addEventListener('online', online);
    document.addEventListener('visibilitychange', shown);
    return () => {
      window.removeEventListener('online', online);
      document.removeEventListener('visibilitychange', shown);
    };
  }, [armed]);
}
