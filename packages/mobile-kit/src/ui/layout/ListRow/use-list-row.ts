import { useTheme } from '../../../theme';
import { useInset } from '../../surface/Inset';
import { listRowPressStyle, listRowStyle } from './list-row.helpers';

export function useListRow() {
  const { color } = useTheme();
  const row = listRowStyle(color, useInset());
  return { row, pressStyle: listRowPressStyle(row, color) };
}
