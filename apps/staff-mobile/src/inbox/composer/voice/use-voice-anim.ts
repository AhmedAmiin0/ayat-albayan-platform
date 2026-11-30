import { useState } from 'react';
import { Animated } from 'react-native';

/** The round button's drag and the slide hint's fade, and their way back to rest. */
export function useVoiceAnim() {
  const [drag] = useState(() => new Animated.Value(0));
  const [hint] = useState(() => new Animated.Value(1));
  /** The round button back under the finger's start, the hint whole. */
  const settle = () => {
    drag.setValue(0);
    hint.setValue(1);
  };
  return { drag, hint, settle };
}
