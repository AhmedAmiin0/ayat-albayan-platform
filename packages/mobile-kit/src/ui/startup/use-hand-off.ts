import { useEffect, useState } from 'react';
import { Animated } from 'react-native';
import { motion } from '../../theme';
import type { HandOff, HandOffInput } from './hand-off.types';

const HAND_OFF_MS = 280;

/** Fades the startup cover out once the app is ready; brings it back when it is not ready again. */
export function useHandOff({ ready, still }: HandOffInput): HandOff {
  const [opacity] = useState(() => new Animated.Value(1));
  const [gone, setGone] = useState(false);
  useEffect(() => {
    // Not ready again (an in-session sign-in still waiting on /auth/me): the cover comes back.
    if (!ready) {
      opacity.setValue(1);
      return undefined;
    }
    const duration = still ? motion.fast : HAND_OFF_MS;
    const run = Animated.timing(opacity, { toValue: 0, duration, useNativeDriver: true });
    run.start(({ finished }) => (finished ? setGone(true) : undefined));
    return () => run.stop();
  }, [ready, still, opacity]);
  return { opacity, gone };
}
