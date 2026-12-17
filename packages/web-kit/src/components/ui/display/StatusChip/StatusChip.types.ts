import type { Glyph, Tone } from '@ab/money';

export interface StatusChipProps {
  tone: Tone;
  /** The ar.json word, e.g. t.enums.leadStatus[status]. Always shown. */
  label: string;
  /** Status shape; spread a status-style entry: `{...leadStatusStyle[s]}`. */
  glyph?: Glyph;
  /** Grades: 1..5 pips instead of a glyph (`{...gradeStyle[g]}`). */
  pips?: number;
  size?: 'md' | 'sm';
  className?: string;
}
