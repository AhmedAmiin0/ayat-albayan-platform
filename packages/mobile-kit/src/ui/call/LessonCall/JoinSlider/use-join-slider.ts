import { callScreenMotion } from '@ab/catalog';
import { useState } from 'react';
import { Animated, type AccessibilityActionEvent, type LayoutChangeEvent } from 'react-native';
import { useCycle } from '../../../motion/use-cycle';
import { usePulse } from '../../../motion/use-pulse';
import { END_SIGN, travelOf } from './join-slider.helpers';
import { sliderStyles } from './join-slider.styles';
import type { JoinSliderProps } from './JoinSlider.types';
import { useSlidePan } from './use-slide-pan';

const { nudge, shine } = callScreenMotion;

/** The slide toward the end, its tap and accessibility answers, the nudge and the shine. */
export function useJoinSlider({ c, still, dir, words, onAnswer }: JoinSliderProps) {
  const [width, setWidth] = useState(0);
  const sign = END_SIGN[dir];
  const { x, pan } = useSlidePan({ sign, travel: travelOf(width), onAnswer });
  const nudging = usePulse({ duration: nudge.ms, still });
  const sweep = useCycle({ duration: shine.ms, still });
  const lean = nudging.interpolate({ inputRange: [0, 1], outputRange: [0, sign * nudge.distance] });
  return {
    s: sliderStyles(c),
    pan,
    knobX: Animated.add(x, lean),
    shineX: sweep.interpolate({ inputRange: [0, 1], outputRange: [0, sign * width] }),
    shineOpacity: still ? 0 : 1,
    flip: dir === 'ltr',
    actions: [{ name: 'activate', label: words.answer }],
    onAction: (e: AccessibilityActionEvent) =>
      e.nativeEvent.actionName === 'activate' ? onAnswer() : undefined,
    onLayout: (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width),
  };
}
