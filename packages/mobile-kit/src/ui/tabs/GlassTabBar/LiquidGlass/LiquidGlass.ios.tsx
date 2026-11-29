import { Capsule } from '@expo/ui/swift-ui';
import { accessibilityHidden, foregroundStyle, glassEffect } from '@expo/ui/swift-ui/modifiers';
import { StyleSheet, View } from 'react-native';
import { ExpoHost } from '../../../surface/ExpoHost';
import type { LiquidGlassProps } from './LiquidGlass.types';

/**
 * The capsule's fill as the system's Liquid Glass: it blurs and tints what scrolls under the bar,
 * which the drawn fill could only fake. The host follows the app's light or dark theme.
 */
export function LiquidGlass({ testID }: LiquidGlassProps) {
  const modifiers = [
    foregroundStyle('clear'),
    glassEffect({ glass: { variant: 'regular' }, shape: 'capsule' }),
    accessibilityHidden(true),
  ];
  const fill = [StyleSheet.absoluteFill, { pointerEvents: 'none' as const }];
  return (
    <View
      testID={testID}
      style={fill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <ExpoHost matchContents={false} style={StyleSheet.absoluteFill} testID="liquid-host">
        <Capsule testID="liquid-capsule" modifiers={modifiers} />
      </ExpoHost>
    </View>
  );
}
