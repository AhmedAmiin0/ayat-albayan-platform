import { Pressable, View } from 'react-native';
import { shape, space, useTheme } from '../../../../../theme';
import { pressScale } from '../../../../../ui';
import type { SwatchProps } from './Swatch.types';

const TARGET = shape.control.touch;
const RING = TARGET - space[2];

/** One choice of the board's tool row: a radio, ringed when picked, so it never rests on colour. */
export function Swatch({ label, selected, onPress, testID, children }: SwatchProps) {
  const { color } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        width: TARGET,
        height: TARGET,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pressScale(pressed, false) }],
      })}
    >
      <View
        style={{
          width: RING,
          height: RING,
          borderRadius: RING / 2,
          borderWidth: shape.stroke.bold,
          borderColor: selected ? color.coverInk : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </View>
    </Pressable>
  );
}
