import type { CSSProperties } from 'react';
import type { CalendarEntry } from '@ab/web-kit/schedule/calendar/calendar.types';

/**
 * `block`: a week block at its time; `stacked`: a week block beside others, too narrow for two
 * words on a line; `line`: one month line; `row`: a row of a group's list.
 */
export type EntryShape = 'block' | 'stacked' | 'line' | 'row';

export interface EntryButtonProps {
  entry: CalendarEntry;
  /** The spoken name: students, teacher, day, time and status. */
  label: string;
  shape: EntryShape;
  /** A block's place in its day column. */
  style?: CSSProperties | undefined;
  onPress: () => void;
}
