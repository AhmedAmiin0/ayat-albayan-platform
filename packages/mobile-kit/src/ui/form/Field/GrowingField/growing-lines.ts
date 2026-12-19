import { type } from '../../../../theme';
import type { GrowingSize } from './GrowingField.types';

/** The text of each size: the composer's 16pt line, the full-screen editor's larger one. */
export const GROWING_TEXT: Readonly<Record<GrowingSize, { fontSize: number; lineHeight: number }>> =
  {
    base: { fontSize: type.size.base, lineHeight: type.lineHeight(type.size.base) },
    lg: { fontSize: type.size.lg, lineHeight: type.lineHeight(type.size.lg) },
  };

/** The lines that fit the tallest box less its padding; past them the text scrolls inside. */
export function growingLines(box: { maxHeight: number; lineHeight: number; pad: number }): number {
  return Math.max(1, Math.floor((box.maxHeight - box.pad) / box.lineHeight));
}
