import type { Glyph, Tone } from '@ab/money';

export interface BookTitleProps {
  title: string;
  statusText: string;
  style: { tone: Tone; glyph: Glyph };
  /** A typed book says so (docs/74 Phase 2). */
  typed: boolean;
}
