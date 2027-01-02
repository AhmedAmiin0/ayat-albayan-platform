import { ActivityIndicator, Pressable, View } from 'react-native';
import { shape, space, useTheme } from '../../../theme';
import type { TileActionProps } from './TileAction.types';

/** A disc in the tile's corner, pressed over the 44 points around it. */
export function TileAction({ label, onPress, busy, icon }: TileActionProps) {
  const { color } = useTheme();
  const disc = 36;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      hitSlop={space[1]}
      style={{
        position: 'absolute',
        top: 2,
        end: 2,
        width: shape.control.touch,
        height: shape.control.touch,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: disc,
          height: disc,
          borderRadius: disc / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: color.inverse,
        }}
      >
        {busy ? <ActivityIndicator size="small" color={color.onInverse} /> : icon(color.onInverse)}
      </View>
    </Pressable>
  );
}
