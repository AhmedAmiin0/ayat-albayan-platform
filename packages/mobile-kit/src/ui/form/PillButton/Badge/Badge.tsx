import { View } from 'react-native';
import { shape, type, useTheme } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';

/** The unread number in its circle (decorative: the pill's name says it). */
export function Badge({ count }: { count: number }) {
  const { color } = useTheme();
  return (
    <View
      style={{
        minWidth: 16,
        height: 16,
        paddingHorizontal: 4,
        borderRadius: shape.radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: color.lapisFill,
      }}
    >
      <AppText
        style={{
          fontFamily: type.ui[700],
          fontSize: 11,
          lineHeight: 16,
          color: color.onLapis,
          fontVariant: ['tabular-nums'],
        }}
      >
        {count}
      </AppText>
    </View>
  );
}
