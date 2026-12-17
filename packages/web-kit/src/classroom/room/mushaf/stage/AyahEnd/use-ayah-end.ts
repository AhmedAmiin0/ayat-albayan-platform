import { useMushafAyah } from '@ab/client-core/mushaf';
import { indicDigits } from '@ab/core';
import { toAyahKey } from '@ab/shared/mushaf';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { SHADED_LOOK } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-look';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { AyahEndProps } from './AyahEnd.types';

/** The ayah end mark: shading for whoever may shade, a plain mark for everyone else. */
export function useAyahEnd({ room, pen, surah, ayah }: AyahEndProps) {
  const key = toAyahKey(surah, ayah);
  const { shaded, canShade } = useMushafAyah(room.mushaf, key);
  const words = canShade ? t.mushaf.shadeAyah : t.mushaf.ayahEnd;
  return {
    glyph: `\u06DD${indicDigits(ayah)}`,
    label: words.replace('{ayah}', mushafNumber(ayah)),
    shaded: shaded || undefined,
    canShade,
    pressed: canShade ? shaded : undefined,
    className: cn(
      'cursor-pointer rounded-sm px-0.5 text-gold-on-cover disabled:cursor-default',
      shaded && SHADED_LOOK,
    ),
    tap: () => pen.tapAyah(key),
  };
}
