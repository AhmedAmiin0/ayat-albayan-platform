import { useBandColor } from '@ab/client-core/books';
import { BAND_COLORS } from '@ab/shared';
import { useId } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { BAND_SWATCH } from '@ab/web-kit/classroom/room/books/book-look';
import type { BandColorsProps } from './BandColors.types';

/** The highlighter's three colours, each named, the picked one checked. */
export function useBandColors({ pen }: BandColorsProps) {
  const picked = useBandColor(pen);
  return {
    titleId: useId(),
    colors: BAND_COLORS.map((c) => ({
      c,
      label: t.bookRoom.colors[c],
      swatch: BAND_SWATCH[c],
      checked: c === picked,
    })),
  };
}
