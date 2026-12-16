import { isStudent, useMushafLastMark, useMushafStatus, wordTextOf } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { GuardianWatchProps } from './GuardianWatch.types';

/** Whoever neither leads nor learns (the guardian, staff who only attend) watches. */
export function useGuardianWatch({ room, page }: GuardianWatchProps) {
  const { mushaf } = room;
  const status = useMushafStatus(mushaf);
  const last = useMushafLastMark(mushaf);
  const W = t.mushaf.watch;
  const word = last === null ? null : (wordTextOf(page, last.w) ?? last.w);
  const line = last === null ? '' : W.status.replace('{kind}', W.kinds[last.k]);
  return {
    shown: !status.leads && !isStudent(mushaf.me.role),
    line: line.replace('{word}', word ?? ''),
  };
}
