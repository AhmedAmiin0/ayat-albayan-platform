import { useState } from 'react';
import { Animated, PanResponder } from 'react-native';
import { knobOffset, slideAnswers } from './join-slider.helpers';
import type { SlidePanInput } from './JoinSlider.types';

/** A finger must move this far sideways before the slide takes the touch from the knob's tap. */
const SLOP = 6;

function createPan(x: Animated.Value, at: SlidePanInput) {
  const settle = () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
  const answer = () => {
    x.setValue(at.sign * at.travel);
    at.onAnswer();
  };
  return PanResponder.create({
    // The knob's Pressable takes a touch first (its tap answers); a sideways move then takes it.
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponderCapture: (_e, g) => Math.abs(g.dx) > SLOP,
    onPanResponderMove: (_e, g) => x.setValue(knobOffset(g.dx, at)),
    onPanResponderRelease: (_e, g) => (slideAnswers(g.dx, at) ? answer() : settle()),
    onPanResponderTerminate: settle,
    onPanResponderTerminationRequest: () => false,
  });
}

/**
 * The knob's drag. The responder is made each render, so it reads the latest reach and answer;
 * nothing re-renders mid-drag (the knob moves on its Animated value).
 */
export function useSlidePan(input: SlidePanInput) {
  const [x] = useState(() => new Animated.Value(0));
  return { x, pan: createPan(x, input) };
}
