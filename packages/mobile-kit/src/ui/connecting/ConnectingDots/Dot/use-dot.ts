import { useCycle } from '../../../motion/use-cycle';
import { CYCLE_MS, PEAK, STAGGER_MS, STILL_DOT_OPACITY } from '../connecting-dots.motion';
import type { DotMotion } from './Dot.types';

/** 0.25 → 1 → 0.25 opacity and 0 → −3 → 0 pt lift every 1.2 s, peaking at 40 %. */
export function useDot(index: number, still: boolean): DotMotion {
  const wave = useCycle({ duration: CYCLE_MS, delay: index * STAGGER_MS, still });
  const inputRange = [0, PEAK, 1];
  const opacity = still
    ? STILL_DOT_OPACITY
    : wave.interpolate({ inputRange, outputRange: [0.25, 1, 0.25] });
  const translateY = still ? 0 : wave.interpolate({ inputRange, outputRange: [0, -3, 0] });
  return { opacity, translateY };
}
