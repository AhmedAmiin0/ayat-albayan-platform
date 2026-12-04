import type { PressableStateCallbackType, ViewStyle } from 'react-native';

export const lineStyle: ViewStyle = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 12,
  minHeight: 44,
};

/** A pressed row takes the sunk surface under its line. */
export const pressStyle =
  (sunk: string) =>
  ({ pressed }: PressableStateCallbackType) => [
    lineStyle,
    pressed ? { backgroundColor: sunk } : null,
  ];
