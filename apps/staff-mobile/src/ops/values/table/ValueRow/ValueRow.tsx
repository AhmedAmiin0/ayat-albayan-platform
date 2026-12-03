import { Pressable, View, type ViewStyle } from 'react-native';
import { useTheme } from '@ab/mobile-kit';
import { rowName } from './value-row.helpers';
import type { ValueRowProps } from './ValueRow.types';
import { ValueRowBody } from './ValueRowBody';

/** The whole row is the 44pt button. */
export function ValueRow(props: ValueRowProps) {
  const { label, value, saving, onPress } = props;
  const { color } = useTheme();
  const row = (pressed: boolean): ViewStyle => ({
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: pressed ? color.sunk : undefined,
  });
  const body = <ValueRowBody label={label} value={value} saving={saving} opens={!!onPress} />;
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={rowName(props)} style={row(false)}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rowName(props)}
      onPress={onPress}
      style={({ pressed }) => row(pressed)}
    >
      {body}
    </Pressable>
  );
}
