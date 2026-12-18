import { useBandColor } from '@ab/client-core/books';
import { BAND_COLORS, type BandColor } from '@ab/shared';
import { t } from '../../../../../lib/i18n/i18n';
import { useTheme } from '../../../../../theme';
import { BAND_TONE } from '../../../look';
import type { BandColorsProps } from './BandColors.types';

/** The three highlighter colours by name, the picked one checked, and its tint for the dot. */
export function useBandColors({ pen }: BandColorsProps) {
  const { color } = useTheme();
  const picked = useBandColor(pen);
  return {
    items: BAND_COLORS.map((c) => ({ value: c, label: t.bookRoom.colors[c] })),
    picked,
    tint: color[BAND_TONE[picked]],
    pick: (c: BandColor) => pen.pickColor(c),
  };
}
