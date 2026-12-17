import { isStudent, surahOnPage, useMushafStatus } from '@ab/client-core/mushaf';
import { PAGE_COUNT, surahName } from '@ab/shared';
import { t } from '../../../../lib/i18n/i18n';
import { locale } from '../../../../lib/i18n/locale';
import { mushafNumber } from '../../look';
import type { MushafToolbarProps } from './MushafToolbar.types';

/**
 * A leader turns everyone's page; a student turns her own (the follow banner brings her back);
 * anyone else only watches, so the turning controls are not theirs.
 */
export function useMushafToolbar({ room }: MushafToolbarProps) {
  const { mushaf } = room;
  const status = useMushafStatus(mushaf);
  return {
    header: t.mushaf.header
      .replace('{name}', surahName(surahOnPage(status.page), locale))
      .replace('{page}', mushafNumber(status.page)),
    turns: status.leads || isStudent(mushaf.me.role),
    turn: status.leads || isStudent(mushaf.me.role) ? ('flex' as const) : ('none' as const),
    atFirst: status.page <= 1,
    atLast: status.page >= PAGE_COUNT,
    prev: () => mushaf.prev(),
    next: () => mushaf.next(),
  };
}
