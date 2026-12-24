import type { Glyph } from '@ab/money';

export interface BlockLineProps {
  text: string;
  /** The first line leads: semibold, after the status glyph when there is one. */
  lead: boolean;
  glyph: Glyph | null;
  ink: string;
  struck: boolean;
}
