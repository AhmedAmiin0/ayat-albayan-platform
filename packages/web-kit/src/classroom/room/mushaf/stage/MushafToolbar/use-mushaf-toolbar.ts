import { isStudent, juzOfPage, surahOnPage, useMushafStatus } from '@ab/client-core/mushaf';
import { PAGE_COUNT, SURAH_COUNT, surahName } from '@ab/shared';
import { firstPageOfSurah } from '@ab/shared/mushaf';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { MushafToolbarProps, SurahOption } from './MushafToolbar.types';

const SURAHS: SurahOption[] = Array.from({ length: SURAH_COUNT }, (_, i) => ({
  value: i + 1,
  name: surahName(i + 1, locale),
}));

/**
 * A leader turns everyone's page; a student turns her own (the follow banner brings her back);
 * anyone else only watches, so the turning controls are not theirs.
 */
export function useMushafToolbar({ room }: MushafToolbarProps) {
  const { mushaf } = room;
  const status = useMushafStatus(mushaf);
  const where = t.mushaf.where
    .replace('{juz}', mushafNumber(juzOfPage(status.page)))
    .replace('{page}', mushafNumber(status.page))
    .replace('{count}', mushafNumber(PAGE_COUNT));
  return {
    where,
    canTurn: status.leads || isStudent(mushaf.me.role),
    surah: surahOnPage(status.page),
    surahs: SURAHS,
    atFirst: status.page <= 1,
    atLast: status.page >= PAGE_COUNT,
    prev: () => mushaf.prev(),
    next: () => mushaf.next(),
    pickSurah: (value: string) => mushaf.goto(firstPageOfSurah(Number(value))),
  };
}
