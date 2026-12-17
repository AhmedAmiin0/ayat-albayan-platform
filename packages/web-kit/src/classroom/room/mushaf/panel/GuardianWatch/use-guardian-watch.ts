import { isStudent, useMushafLastMark, useMushafStatus, wordTextOf } from '@ab/client-core/mushaf';
import { surahName, type WordKey } from '@ab/shared';
import { wordParts, type MushafPage } from '@ab/shared/mushaf';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { GuardianWatchProps } from './GuardianWatch.types';

/** The word itself when it is on the page on screen, else its surah and verse. */
function wordName(page: MushafPage | undefined, word: WordKey): string {
  const [surah, ayah] = wordParts(word);
  return wordTextOf(page, word) ?? `${surahName(surah, locale)} ${mushafNumber(ayah)}`;
}

/** Whoever neither leads nor learns (the guardian, staff who only attend) watches. */
export function useGuardianWatch({ room, page }: GuardianWatchProps) {
  const { mushaf } = room;
  const status = useMushafStatus(mushaf);
  const last = useMushafLastMark(mushaf);
  const W = t.mushaf.watch;
  const line = last === null ? '' : W.status.replace('{kind}', W.kinds[last.k]);
  return {
    shown: !status.leads && !isStudent(mushaf.me.role),
    line: last === null ? '' : line.replace('{word}', wordName(page, last.w)),
  };
}
