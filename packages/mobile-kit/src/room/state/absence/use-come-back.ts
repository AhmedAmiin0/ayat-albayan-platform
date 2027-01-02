import { deviceNowMs } from '@ab/client-core';
import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';
import { wasAway } from './absence';

interface ComeBackInput {
  /** The question the phone has out, in one of its own boxes. */
  asking: () => Promise<unknown> | null;
  onBack: () => void;
}

/** Leaves now; answers how long a box stood over the app, and how long it was away since. */
function leave(question: Promise<unknown> | null) {
  const left = deviceNowMs();
  let answered = question ? null : left;
  const stamp = () => {
    answered = deviceNowMs();
  };
  question?.then(stamp, stamp);
  return () => {
    const now = deviceNowMs();
    const since = answered ?? now;
    return { box: since - left, out: now - since };
  };
}

/**
 * Back in the app after a real absence. Android tells a box over the app and another app in front
 * of it in the same way, so the two are told apart by the question that is out. Its answer can lead
 * straight into another app, such as the one whose screen is to be shared.
 */
export function useComeBack({ asking, onBack }: ComeBackInput): void {
  const leaving = useEffectEvent(() => leave(asking()));
  const back = useEffectEvent(onBack);
  useEffect(() => {
    let left: ReturnType<typeof leave> | null = null;
    const change = AppState.addEventListener('change', (state) => {
      if (state === 'background') left ??= leaving();
      if (state !== 'active' || !left) return;
      const absence = left();
      left = null;
      if (wasAway(absence)) back();
    });
    return () => change.remove();
  }, []);
}
