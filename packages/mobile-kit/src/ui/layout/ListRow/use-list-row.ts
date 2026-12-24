import { useTheme } from '../../../theme';
import { useInset } from '../../surface/Inset';
import type { ListRowProps } from './ListRow.types';
import { listRowPressStyle, listRowStyle } from './list-row.helpers';

/** The body never gets the press props: a tap belongs to the row's Pressable alone. */
export function useListRow({
  onPress,
  accessibilityHint,
  accessibilityLabel,
  ...body
}: ListRowProps) {
  const { color } = useTheme();
  const row = listRowStyle(color, useInset());
  const pressStyle = listRowPressStyle(row, color);
  return { row, pressStyle, onPress, accessibilityHint, accessibilityLabel, body };
}
