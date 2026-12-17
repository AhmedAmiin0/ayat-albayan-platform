import { isStudent, juzOfPage, useMushafStatus } from '@ab/client-core/mushaf';
import { PAGE_COUNT } from '@ab/shared';
import { t } from '../../../../lib/i18n/i18n';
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
    where: t.mushaf.where
      .replace('{juz}', mushafNumber(juzOfPage(status.page)))
      .replace('{page}', mushafNumber(status.page))
      .replace('{count}', mushafNumber(PAGE_COUNT)),
    turn: status.leads || isStudent(mushaf.me.role) ? ('flex' as const) : ('none' as const),
    atFirst: status.page <= 1,
    atLast: status.page >= PAGE_COUNT,
    prev: () => mushaf.prev(),
    next: () => mushaf.next(),
  };
}
