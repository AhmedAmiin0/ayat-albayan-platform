import { lastMarkLine, useMushafWatch, type WatchWords } from '@ab/client-core/mushaf';
import { surahName, type WordKey } from '@ab/shared';
import { wordParts } from '@ab/shared/mushaf';
import { t } from '../../../../lib/i18n/i18n';
import { locale } from '../../../../lib/i18n/locale';
import { mushafNumber } from '../../look';
import type { GuardianWatchProps } from './GuardianWatch.types';

const placeOf = (word: WordKey): string => {
  const [surah, ayah] = wordParts(word);
  return `${surahName(surah, locale)} ${mushafNumber(ayah)}`;
};

const WATCH: WatchWords = {
  status: t.mushaf.watch.status,
  kinds: t.mushaf.watch.kinds,
  place: placeOf,
};

/** Whoever neither leads nor learns (the guardian, staff who only attend) watches. */
export function useGuardianWatch({ room, page }: GuardianWatchProps) {
  const { shown, last } = useMushafWatch(room.mushaf);
  return { shown, line: lastMarkLine(last, { page, words: WATCH }) };
}
