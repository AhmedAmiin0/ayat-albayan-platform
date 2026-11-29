import { useTheme } from '../../../theme';
import { useInset } from '../../surface/Inset';
import type { ListRowProps } from './ListRow.types';
import { listRowPressStyle, listRowStyle } from './list-row.helpers';

/** The body never gets the press props: a tap belongs to the row's Pressable alone. */
export function useListRow({ onPress, accessibilityHint, ...body }: ListRowProps) {
  const { color } = useTheme();
  const row = listRowStyle(color, useInset());
  return { row, pressStyle: listRowPressStyle(row, color), onPress, accessibilityHint, body };
}
