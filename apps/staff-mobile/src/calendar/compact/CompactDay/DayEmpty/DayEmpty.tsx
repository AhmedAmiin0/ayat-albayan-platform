import { useTheme } from '@ab/mobile-kit';
import { DAY_EMPTY_VIEWS } from './day-empty.views';
import type { DayEmptyProps } from './DayEmpty.types';

/** An empty list: still loading, the read failed, or nothing on the day (or under the pill). */
export function DayEmpty(props: DayEmptyProps) {
  const { color } = useTheme();
  return DAY_EMPTY_VIEWS[props.kind](props, color);
}
