import { useEffect, useState } from 'react';
import { Animated } from 'react-native';
import { badgeRun, TICK_LENGTH, TRAVEL } from './badge-pop';
import type { BadgePop } from './badge-pop.types';

/** Reduce Motion shows the badge finished: no pop, the tick already drawn. */
export function useBadgePop(still: boolean): BadgePop {
  const [scale] = useState(() => new Animated.Value(still ? 1 : 0.6));
  const [dash] = useState(() => new Animated.Value(still ? 0 : TRAVEL));
  useEffect(() => {
    if (still) {
      scale.setValue(1);
      dash.setValue(0);
      return undefined;
    }
    const run = badgeRun(scale, dash);
    run.start();
    return () => run.stop();
  }, [still, scale, dash]);
  const dashOffset = dash.interpolate({ inputRange: [0, TRAVEL], outputRange: [0, TICK_LENGTH] });
  return { scale, dashOffset };
}
