import { useEffect, useState } from 'react';
import { Animated } from 'react-native';
import { motion } from '../../theme';

const HAND_OFF_MS = 280;

/**
 * The cover's opacity: it fades out once `ready`, and `gone` turns true when the fade finished.
 * Not ready again (an in-session sign-in still waiting on /auth/me): the cover comes back.
 */
export function useHandOff(ready: boolean, still: boolean) {
  const [opacity] = useState(() => new Animated.Value(1));
  const [gone, setGone] = useState(false);
  useEffect(() => {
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
