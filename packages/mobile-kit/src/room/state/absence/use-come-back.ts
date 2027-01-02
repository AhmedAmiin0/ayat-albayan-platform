import { deviceNowMs } from '@ab/client-core';
import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';
import { wasAway } from './absence';

interface ComeBackInput {
  /** One of the phone's own boxes is up. */
  asking: () => boolean;
  onBack: () => void;
}

/**
 * Back in the app after a real absence. Android tells a box over the app and another app in front
 * of it in the same way, so the two are told apart by the question that is out and by the time.
 */
export function useComeBack({ asking, onBack }: ComeBackInput): void {
  const leaving = useEffectEvent(() => ({ at: deviceNowMs(), box: asking() }));
  const back = useEffectEvent(onBack);
  useEffect(() => {
    let left: ReturnType<typeof leaving> | null = null;
    const change = AppState.addEventListener('change', (state) => {
      if (state === 'background') left ??= leaving();
      if (state !== 'active' || !left) return;
      const { at, box } = left;
      left = null;
      if (wasAway({ ms: deviceNowMs() - at, box })) back();
    });
    return () => change.remove();
  }, []);
}
