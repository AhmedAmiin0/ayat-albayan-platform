import { View } from 'react-native';
import { AppText } from '../../../../../ui';
import { shape, space, type, useTheme } from '../../../../../theme';
import { kindSwatch, SWATCH_BOX } from '../../../look';
import type { MarkRowItemProps } from './MarkRowItem.types';

/** One marked word: its swatch, the word in the mushaf font, its kind and verse. */
export function MarkRowItem({ row, face }: MarkRowItemProps) {
  const { color } = useTheme();
  return (
    <View
      accessible
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[2],
        padding: space[2],
        borderRadius: shape.radius.md,
        backgroundColor: color.sunk,
      }}
    >
      <View style={[SWATCH_BOX, kindSwatch(row.kind, color)]} />
      <AppText style={{ fontFamily: face, fontSize: type.size.lg, color: color.ink }}>
        {row.text}
      </AppText>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        <AppText style={{ fontSize: type.size['2xs'], color: color.ink3 }}>{row.label}</AppText>
      </View>
    </View>
  );
}
