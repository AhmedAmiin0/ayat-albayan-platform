import type { Glyph, StatusStyle } from '@ab/money';
import type { TimedItem, WeekBlock as Block } from '@ab/schedule';
import type { CalendarWeekProps } from '../CalendarWeek.types';

export interface WeekBlockProps<L extends TimedItem> extends Pick<
  CalendarWeekProps<L>,
  'text' | 'group' | 'onItem' | 'onGroup'
> {
  block: Block<L>;
  date: string;
  at: { from: number; hour: number };
}

/** What a block shows and says, and what a tap opens. */
export interface BlockFace {
  /** The first line leads (the time, or the count); the next is the name. */
  lines: { key: string; text: string }[];
  spoken: string;
  look: StatusStyle;
  /** A lesson's status shape before its time; a group has none. */
  glyph: Glyph | null;
  press: () => void;
}
