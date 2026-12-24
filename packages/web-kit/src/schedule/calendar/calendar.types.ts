import type { Glyph, Tone } from '@ab/money';

/** How one lesson reads in a calendar: the caller's words, the kit's layout. */
export interface CalendarEntry {
  /** Its start as the viewer reads it, e.g. «5:00 م». */
  time: string;
  /** Who learns: the students' names. */
  title: string;
  /** Who teaches. */
  detail: string;
  /** The status look and word; the word is always shown, colour only confirms it. */
  status: { tone: Tone; glyph: Glyph; label: string };
}

/** A whole-minute span of one day, from its midnight. */
export interface MinuteSpan {
  start: number;
  end: number;
}

/** Where a block sits: its minutes and its column among `columns` side by side. */
export interface BlockPlace extends MinuteSpan {
  column: number;
  columns: number;
}
