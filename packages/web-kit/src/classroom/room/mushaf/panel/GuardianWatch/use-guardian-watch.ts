import { lastMarkLine, useMushafWatch, type WatchWords } from '@ab/client-core/mushaf';
import { surahName, type WordKey } from '@ab/shared';
import { wordParts } from '@ab/shared/mushaf';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { roomWords } from '@ab/web-kit/classroom/room/mushaf/room/room-words';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { GuardianWatchProps } from './GuardianWatch.types';

/** A word off the page on screen: its surah and verse. */
function place(word: WordKey): string {
  const [surah, ayah] = wordParts(word);
  return `${surahName(surah, locale)} ${mushafNumber(ayah)}`;
}

/** Whoever neither leads nor learns (the guardian, staff who only attend) watches. */
export function useGuardianWatch({ room, page }: GuardianWatchProps) {
  const watch = useMushafWatch(room.mushaf);
  const { status, note } = roomWords(room).watch;
  const words: WatchWords = { status, kinds: t.mushaf.watch.kinds, place };
  return { shown: watch.shown, note, line: lastMarkLine(watch.last, { page, words }) };
}
