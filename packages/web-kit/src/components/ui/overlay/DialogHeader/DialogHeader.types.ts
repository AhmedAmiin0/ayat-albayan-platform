import type { Glyph, Tone } from '@ab/money';
import type { ReactNode } from 'react';

export interface DialogHeaderProps {
  title: string;
  titleId: string;
  descId: string;
  onClose: () => void;
  description?: ReactNode;
  glyph?: { tone: Tone; shape: Glyph };
  /** The layout's phone classes: the sheet's top bar, or none for a compact confirm. */
  className?: string;
}
