import { Capsule } from '@expo/ui/swift-ui';
import { accessibilityHidden, foregroundStyle, glassEffect } from '@expo/ui/swift-ui/modifiers';
import { StyleSheet, View } from 'react-native';
import { ExpoHost } from '../../../surface/ExpoHost';
import type { LiquidGlassProps } from './LiquidGlass.types';

const GLASS = [
  foregroundStyle('clear'),
  glassEffect({ glass: { variant: 'regular' }, shape: 'capsule' }),
  accessibilityHidden(true),
];
const FILL = [StyleSheet.absoluteFill, { pointerEvents: 'none' as const }];

/**
 * The capsule's fill as the system's Liquid Glass: it blurs and tints what scrolls under the bar,
 * which the drawn fill could only fake. The host follows the app's light or dark theme.
 */
export function LiquidGlass({ testID }: LiquidGlassProps) {
  return (
    <View
      testID={testID}
      style={FILL}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <ExpoHost matchContents={false} style={StyleSheet.absoluteFill} testID="liquid-host">
        <Capsule testID="liquid-capsule" modifiers={GLASS} />
      </ExpoHost>
    </View>
  );
}
