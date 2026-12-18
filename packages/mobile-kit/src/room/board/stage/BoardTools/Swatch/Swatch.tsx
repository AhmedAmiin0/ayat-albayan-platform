import { Pressable, View } from 'react-native';
import { useTheme } from '../../../../../theme';
import { swatchHit, swatchRing } from './swatch.helpers';
import type { SwatchProps } from './Swatch.types';

/** One choice of the board's tool row: a radio, ringed when picked, so it never rests on colour. */
export function Swatch({ label, selected, onPress, testID, children }: SwatchProps) {
  const { color } = useTheme();
  const ring = swatchRing(selected ? color.coverInk : null);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={swatchHit}
    >
      <View style={ring}>{children}</View>
    </Pressable>
  );
}
