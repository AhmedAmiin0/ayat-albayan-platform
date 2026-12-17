import { SURAH_COUNT, surahName } from '@ab/shared';
import { firstPageOfSurah } from '@ab/shared/mushaf';
import { useState } from 'react';
import { t } from '../../../../lib/i18n/i18n';
import { locale } from '../../../../lib/i18n/locale';
import { mushafNumber } from '../../look';
import type { SurahPickerProps } from './SurahPicker.types';

const SURAHS = Array.from({ length: SURAH_COUNT }, (_, i) => ({
  surah: i + 1,
  name: t.mushaf.surahTitle.replace('{name}', surahName(i + 1, locale)),
  page: mushafNumber(firstPageOfSurah(i + 1)),
}));

/** The 114 surahs; a pick turns to the page the surah starts on (everyone's, for a leader). */
export function useSurahPicker({ room }: SurahPickerProps) {
  const [open, setOpen] = useState(false);
  return {
    open,
    rows: SURAHS,
    show: () => setOpen(true),
    hide: () => setOpen(false),
    pick: (surah: number) => {
      setOpen(false);
      room.mushaf.goto(firstPageOfSurah(surah));
    },
  };
}
