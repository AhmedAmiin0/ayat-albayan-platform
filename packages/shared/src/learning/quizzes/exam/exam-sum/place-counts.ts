import type { SchemeBody, SchemeKind } from '../../schemes';
import { liveTaps, type ExamTap } from '../taps';
import type { CountedPlace, ExamSession } from './exam-sum.types';

const isLost = ({ lose_after: lose }: SchemeBody, counts: CountedPlace['counts']): boolean =>
  lose !== null && (counts[lose.kind] ?? 0) > lose.count;

const countKinds = (scheme: SchemeBody, taps: readonly ExamTap[]): CountedPlace['counts'] =>
  Object.fromEntries(
    scheme.kinds.map(({ key }) => [key, taps.filter(({ kind }) => kind === key).length]),
  );

/**
 * All places but the skipped ones, whose taps count nowhere. One that still waits keeps its share:
 * else the first lost place would take the whole exam until the second begins.
 */
export function countedPlaces({ scheme, places, taps }: ExamSession): CountedPlace[] {
  const counted = liveTaps(taps);
  return places
    .filter(({ state }) => state !== 'skipped')
    .map(({ no, state }) => {
      const counts = countKinds(
        scheme,
        counted.filter((tap) => tap.place_no === no),
      );
      return { no, heard: state === 'heard', lost: isLost(scheme, counts), counts };
    });
}

/**
 * How many taps of a kind cost something, per place. Free ones go to the places in their order,
 * not to the taps in theirs, and a lost place uses them up too: else losing it helped the next.
 */
export function chargedCounts(kind: SchemeKind, places: readonly CountedPlace[]): number[] {
  let left = kind.free;
  return places.map(({ counts }) => {
    const count = counts[kind.key] ?? 0;
    const free = Math.min(count, kind.free_per === 'place' ? kind.free : left);
    left -= free;
    return count - free;
  });
}
