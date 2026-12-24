import { wordParts } from '../../../../schedule/mushaf';
import { joinRanges, type AyahRange } from '../part';
import { liveTaps } from '../taps';
import type { HeardExam } from './to-repeat.types';

const ayahOf = (word: string): AyahRange => {
  const [surah, ayah] = wordParts(word);
  return { surah, from: ayah, to: ayah };
};

/** What the child should go over again: the marked ayahs, or a whole place lost or only counted. */
export function toRepeat({ places, taps, lost }: HeardExam): AyahRange[] {
  const marks = liveTaps(taps);
  const ranges = places.flatMap(({ no, range, skipped }) => {
    if (range === null || skipped) return [];
    const words = marks.filter((tap) => tap.place_no === no).map(({ word }) => word);
    const whole = lost.includes(no) || words.includes(null);
    return whole ? [range] : words.flatMap((word) => (word === null ? [] : [ayahOf(word)]));
  });
  return joinRanges(ranges);
}
