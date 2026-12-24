import type { SchemeBody, SchemeKind } from '../../schemes';
import { liveTaps, type ExamTap } from '../taps';
import type { ExamPlaceSum } from './exam-sum.schemas';
import type { ExamSession } from './exam-sum.types';

const isLost = ({ lose_after: lose }: SchemeBody, counts: ExamPlaceSum['counts']): boolean =>
  lose !== null && (counts[lose.kind] ?? 0) > lose.count;

const countKinds = (scheme: SchemeBody, taps: readonly ExamTap[]): ExamPlaceSum['counts'] =>
  Object.fromEntries(
    scheme.kinds.map(({ key }) => [key, taps.filter(({ kind }) => kind === key).length]),
  );

/** The places that were heard; a skipped one has no share, so its taps count nowhere. */
export function heardPlaces({ scheme, places, taps }: ExamSession): ExamPlaceSum[] {
  const counted = liveTaps(taps);
  return places
    .filter(({ skipped }) => !skipped)
    .map(({ no }) => {
      const counts = countKinds(
        scheme,
        counted.filter((tap) => tap.place_no === no),
      );
      return { no, lost: isLost(scheme, counts), counts };
    });
}

/**
 * How many taps of a kind cost something, per place. Free ones go to the places in their order,
 * not to the taps in theirs, and a lost place uses them up too: else losing it helped the next.
 */
export function chargedCounts(kind: SchemeKind, places: readonly ExamPlaceSum[]): number[] {
  let left = kind.free;
  return places.map(({ counts }) => {
    const count = counts[kind.key] ?? 0;
    const free = Math.min(count, kind.free_per === 'place' ? kind.free : left);
    left -= free;
    return count - free;
  });
}
