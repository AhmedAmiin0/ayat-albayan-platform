import { wordParts } from '../../../../schedule/mushaf';
import { examSumOf, type ExamSession } from '../exam-sum';
import { joinRanges, type AyahRange } from '../part';
import { liveTaps } from '../taps';

const ayahsOf = (word: string | null): AyahRange[] => {
  if (word === null) return [];
  const [surah, ayah] = wordParts(word);
  return [{ surah, from: ayah, to: ayah }];
};

const holds = (place: AyahRange, ayah: AyahRange): boolean =>
  ayah.surah === place.surah && ayah.from >= place.from && ayah.to <= place.to;

/** What the child should go over again: the marked ayahs, or a whole place lost or only counted. */
export function toRepeat(session: ExamSession): AyahRange[] {
  const kinds = new Set(session.scheme.kinds.map(({ key }) => key));
  const marks = liveTaps(session.taps).filter(({ kind }) => kinds.has(kind));
  const lost = examSumOf(session).places.flatMap((place) => (place.lost ? [place.no] : []));
  const ranges = session.places.flatMap(({ no, range, state }) => {
    if (range === null || state === 'skipped') return [];
    const words = marks.filter((tap) => tap.place_no === no).map(({ word }) => word);
    const whole = lost.includes(no) || words.includes(null);
    return whole ? [range] : words.flatMap(ayahsOf).filter((ayah) => holds(range, ayah));
  });
  return joinRanges(ranges);
}
