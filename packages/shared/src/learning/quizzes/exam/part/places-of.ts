import { ayahWordCount } from '../../../../schedule/mushaf';
import type { AyahRange } from './exam-part.schemas';
import { joinRanges } from './join-ranges';

/** A page of the 604 page mushaf holds about 128 words. */
const HALF_PAGE = 64;

export const wordsIn = ({ surah, from, to }: AyahRange): number =>
  Array.from({ length: to - from + 1 }, (_, i) => ayahWordCount({ surah, ayah: from + i })).reduce(
    (sum, words) => sum + words,
    0,
  );

/** Whole ayahs until the place is long enough. */
function grow(places: readonly AyahRange[], next: AyahRange): AyahRange[] {
  const last = places.at(-1);
  return last === undefined || wordsIn(last) >= HALF_PAGE
    ? [...places, next]
    : [...places.slice(0, -1), { ...last, to: next.to }];
}

/** A rest under half a place is too little to hear: it joins the place before it. */
function closeEnd(places: AyahRange[]): AyahRange[] {
  const [before, last] = places.slice(-2);
  return before !== undefined && last !== undefined && wordsIn(last) < HALF_PAGE / 2
    ? [...places.slice(0, -2), { ...before, to: last.to }]
    : places;
}

const cut = ({ surah, from, to }: AyahRange): AyahRange[] => {
  const ayahs = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return closeEnd(
    ayahs.reduce<AyahRange[]>((places, ayah) => grow(places, { surah, from: ayah, to: ayah }), []),
  );
};

/** All places of about half a page an exam of this part may draw from, in mushaf order. */
export const placesOf = (ranges: readonly AyahRange[]): AyahRange[] =>
  joinRanges(ranges).flatMap(cut);
