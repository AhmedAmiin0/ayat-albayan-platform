import type { Animated } from 'react-native';

export interface HandOffInput {
  ready: boolean;
  /** Reduce Motion: the fade takes the fast step. */
  still: boolean;
}

export interface HandOff {
  opacity: Animated.Value;
  /** The fade finished; the cover can unmount while the app stays ready. */
  gone: boolean;
}
