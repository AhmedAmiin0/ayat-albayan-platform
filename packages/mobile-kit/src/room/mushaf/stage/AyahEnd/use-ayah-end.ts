import { useMushafAyah } from '@ab/client-core/mushaf';
import { indicDigits } from '@ab/core';
import { toAyahKey } from '@ab/shared/mushaf';
import { t } from '../../../../lib/i18n/i18n';
import { useTheme } from '../../../../theme';
import { mushafNumber } from '../../look';
import type { AyahEndProps } from './AyahEnd.types';

/** The ayah end mark: a tap shades the verse for whoever may shade, a plain mark otherwise. */
export function useAyahEnd({ room, pen, surah, ayah }: AyahEndProps) {
  const { color } = useTheme();
  const key = toAyahKey(surah, ayah);
  const { shaded, canShade } = useMushafAyah(room.mushaf, key);
  const words = canShade ? t.mushaf.shadeAyah : t.mushaf.ayahEnd;
  return {
    key,
    glyph: `\u06DD${indicDigits(ayah)}`,
    label: words.replace('{ayah}', mushafNumber(ayah)),
    shaded,
    canShade,
    style: { color: color.gold, backgroundColor: shaded ? color.okSoft : undefined },
    tap: canShade ? () => pen.tapAyah(key) : undefined,
  };
}
