import type { StatusStyle } from '@ab/money';

/** What a block or a month line shows of one item, given by the app in its own words. */
export interface CalendarItemText<L> {
  /** The start on the viewer's clock. */
  time: (item: L) => string;
  /** A short name, e.g. the first student's first name. */
  title: (item: L) => string;
  /** The spoken name: students, teacher, day, time and status. */
  spoken: (item: L) => string;
  /** The status tone and glyph; the struck glyph draws an outline with struck words. */
  look: (item: L) => StatusStyle;
}

/** A day head: the short weekday, the day of the month and the spoken day. */
export interface CalendarDayText {
  weekday: string;
  number: string;
  spoken: string;
  today: boolean;
}

export interface ItemColors {
  fill: string;
  bar: string;
  border: 'solid' | 'dashed';
  struck: boolean;
}
