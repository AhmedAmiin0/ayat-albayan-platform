import { useRef, useState } from 'react';
import {
  type AccessibilityActionEvent,
  type GestureResponderEvent,
  I18nManager,
  type LayoutChangeEvent,
} from 'react-native';
import { touchFraction } from '../voice-math';
import { STEP_S, a11yOf } from './waveform.helpers';
import type { WaveformInput } from './Waveform.types';

export function useWaveform({ progress, onSeek, seek }: WaveformInput) {
  const widthRef = useRef(0);
  const [held, setHeld] = useState<number | null>(null);
  const at = (e: GestureResponderEvent) =>
    touchFraction(e.nativeEvent.locationX, widthRef.current, I18nManager.isRTL);
  const onLayout = (e: LayoutChangeEvent): void => {
    widthRef.current = e.nativeEvent.layout.width;
  };
  const onStep = (e: AccessibilityActionEvent) =>
    seek?.onStep(e.nativeEvent.actionName === 'increment' ? STEP_S : -STEP_S);
  const onHold = (e: GestureResponderEvent) => setHeld(at(e));
  const onRelease = () => {
    if (held !== null) onSeek(held);
    setHeld(null);
  };
  const onDrop = () => setHeld(null);
  const a11y = a11yOf(seek);
  return { a11y, shown: held ?? progress, onLayout, onStep, onHold, onRelease, onDrop };
}
