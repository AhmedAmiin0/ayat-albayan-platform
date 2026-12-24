import type { Glyph } from '@ab/money';

/** What one stage row says, for a lead's answer or a deal's free stage. */
export interface StageRowWords {
  id: string;
  name: string;
  /** The lead status mark (a shape as well as a colour); custom stages have none. */
  glyph: Glyph | null;
  /** The button's label; null = a plain row with `why`. */
  button: string | null;
  hint: string | null;
  why: string;
}

export interface StageRowProps {
  row: StageRowWords;
  onPick: () => void;
}
