import type { ReactNode } from 'react';
import type { GlyphTileProps } from './GlyphTile';

export interface DialogHeaderProps {
  title: string;
  titleId: string;
  descId: string;
  onClose: () => void;
  /** It can not be closed now: the close button is off. */
  held?: boolean;
  description?: ReactNode;
  glyph?: GlyphTileProps['glyph'];
  /** The layout's phone classes: the sheet's top bar, or none for a compact confirm. */
  className?: string;
}
