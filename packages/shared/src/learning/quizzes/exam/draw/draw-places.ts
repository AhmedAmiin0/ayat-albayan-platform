import { chanceOf } from '../../chance';
import { placesOf, type AyahRange } from '../part';
import type { DrawPlan } from './draw-places.types';

const overlaps = (a: AyahRange, b: AyahRange): boolean =>
  a.surah === b.surah && a.from <= b.to && b.from <= a.to;

const outside = (places: readonly AyahRange[], taken: readonly AyahRange[]): AyahRange[] =>
  places.filter((place) => !taken.some((one) => overlaps(place, one)));

/** The part in `count` equal runs, so no end of it is ever left out. */
function shares(places: readonly AyahRange[], count: number): AyahRange[][] {
  const drawn = Math.min(count, places.length);
  return Array.from({ length: drawn }, (_, share) =>
    places.filter((_place, i) => Math.floor((i * drawn) / places.length) === share),
  );
}

const pick = (places: readonly AyahRange[], chance: number): AyahRange[] => {
  const at = places.length === 0 ? 0 : chance % places.length;
  return places.slice(at, at + 1);
};

const orAll = (some: readonly AyahRange[], all: readonly AyahRange[]): readonly AyahRange[] =>
  some.length > 0 ? some : all;

/** One place out of each share, in mushaf order; fewer when the part holds fewer. */
export const drawPlaces = ({ ranges, count, seed, avoid = [] }: DrawPlan): AyahRange[] =>
  shares(placesOf(ranges), count).flatMap((share, i) =>
    pick(orAll(outside(share, avoid), share), chanceOf(seed, i)),
  );

const inOrder = (a: AyahRange, b: AyahRange): number => a.surah - b.surah || a.from - b.from;

/** Another place for number `no`, from the same share when it has one; null when none is left. */
export function swapPlace(
  plan: DrawPlan,
  places: readonly AyahRange[],
  no: number,
): AyahRange[] | null {
  const all = placesOf(plan.ranges);
  const share = outside(shares(all, plan.count)[no - 1] ?? [], places);
  const [next] = pick(orAll(share, outside(all, places)), chanceOf(plan.seed, no));
  if (next === undefined || no > places.length) return null;
  return places.map((place, i) => (i === no - 1 ? next : place)).sort(inOrder);
}
