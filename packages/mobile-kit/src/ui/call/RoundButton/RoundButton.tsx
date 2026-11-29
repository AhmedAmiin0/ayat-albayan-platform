import { Pressable, View } from 'react-native';
import { type, useTheme } from '../../../theme';
import { AppText } from '../../primitives/AppText';
import { LiquidGlass } from '../../surface/LiquidGlass';
import type { RoundButtonProps } from './RoundButton.types';
import { useRoundButton } from './use-round-button';

/**
 * A call control (WhatsApp's round buttons): a 64pt circle and its word under it. On iOS 26 an off
 * control sits on the system's Liquid Glass, as the system's own call controls do.
 */
export function RoundButton({ label, tone, onPress, pressed, icon, ...a11y }: RoundButtonProps) {
  const { color } = useTheme();
  const { fill, ink, edge, liquid } = useRoundButton(tone, pressed);
  return (
    <View style={{ alignItems: 'center', gap: 8, minWidth: 72 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11y.accessibilityLabel ?? label}
        accessibilityState={pressed === undefined ? undefined : { selected: pressed }}
        onPress={onPress}
        style={({ pressed: down }) => ({
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: fill,
          ...edge,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: down ? 0.85 : 1,
        })}
      >
        {liquid ? <LiquidGlass testID="round-glass" /> : null}
        {icon(ink)}
      </Pressable>
      <AppText
        importantForAccessibility="no"
        style={{
          fontSize: type.size.xs,
          lineHeight: type.lineHeight(type.size.xs),
          color: color.coverInk,
        }}
      >
        {label}
      </AppText>
    </View>
  );
}
