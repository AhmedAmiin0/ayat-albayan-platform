import type { ViewStyle } from 'react-native';
import { useTheme } from '@ab/mobile-kit';
import { rowName } from './value-row.helpers';
import type { ValueRowProps } from './ValueRow.types';

export function useValueRow(props: ValueRowProps) {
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
  const { label, value, saving, onPress } = props;
  return { row, name: rowName(props), body: { label, value, saving, opens: !!onPress } };
}
