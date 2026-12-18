import type { PressableStateCallbackType, ViewStyle } from 'react-native';
import { shape, space } from '../../../../../theme';
import { pressScale } from '../../../../../ui';

const TARGET = shape.control.touch;
const RING = TARGET - space[2];

/** The 44 pt target, a little smaller while pressed. */
export const swatchHit = ({ pressed }: PressableStateCallbackType): ViewStyle => ({
  width: TARGET,
  height: TARGET,
  alignItems: 'center',
  justifyContent: 'center',
  transform: [{ scale: pressScale(pressed, false) }],
});

/** The ring around the dot: drawn in the room's ink when picked, clear otherwise. */
export const swatchRing = (ink: string | null): ViewStyle => ({
  width: RING,
  height: RING,
  borderRadius: RING / 2,
  borderWidth: shape.stroke.bold,
  borderColor: ink ?? 'transparent',
  alignItems: 'center',
  justifyContent: 'center',
});
