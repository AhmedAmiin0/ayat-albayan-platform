import { useEffect, useState } from 'react';
import { Animated } from 'react-native';

/** An opacity that fades from 0 to 1 once, on mount (no movement, so also under Reduce Motion). */
export function useFadeIn(): Animated.Value {
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
  }, [opacity]);
  return opacity;
}
