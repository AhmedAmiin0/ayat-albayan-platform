import { View } from 'react-native';
import type { LiquidGlassProps } from './LiquidGlass.types';

/** Liquid Glass exists on iOS alone, and capsuleSurface asks for it there only: an empty fill. */
export function LiquidGlass({ testID }: LiquidGlassProps) {
  return <View testID={testID} />;
}
