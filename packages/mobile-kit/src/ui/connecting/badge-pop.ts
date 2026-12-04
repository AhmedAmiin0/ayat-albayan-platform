import { Animated, Easing } from 'react-native';

/** The design's dash travel (24 → 0), mapped onto the tick's real length to draw over 360 ms. */
export const TRAVEL = 24;
export const TICK_LENGTH = 11.4;
const POP_MS = 320;
const DRAW_MS = 360;
const DRAW_DELAY_MS = 120;

/** The pop runs on the native driver; the SVG dash cannot, so the draw runs on the JS driver. */
export function badgeRun(scale: Animated.Value, dash: Animated.Value) {
  const easing = Easing.out(Easing.cubic);
  const pop = (toValue: number, duration: number) =>
    Animated.timing(scale, { toValue, duration, easing, useNativeDriver: true });
  const draw = Animated.timing(dash, {
    toValue: 0,
    duration: DRAW_MS,
    delay: DRAW_DELAY_MS,
    easing,
    useNativeDriver: false,
  });
  return Animated.parallel([
    Animated.sequence([pop(1.12, POP_MS * 0.6), pop(1, POP_MS * 0.4)]),
    draw,
  ]);
}
