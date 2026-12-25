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

const firstWithAny = (pools: readonly (readonly AyahRange[])[]): readonly AyahRange[] =>
  pools.find((pool) => pool.length > 0) ?? [];

/** One place out of each share, in mushaf order; fewer when the part holds fewer. */
export const drawPlaces = ({ ranges, count, seed, avoid = [] }: DrawPlan): AyahRange[] =>
  shares(placesOf(ranges), count).flatMap((share, i) =>
    pick(firstWithAny([outside(share, avoid), share]), chanceOf(seed, i)),
  );

const inOrder = (a: AyahRange, b: AyahRange): number => a.surah - b.surah || a.from - b.from;

/**
 * Another place for number `no`, null when none is left. One not heard before comes first, then
 * one of the same share: with what was swapped away in `avoid`, pressing on never goes in circles.
 */
export function swapPlace(
  plan: DrawPlan,
  places: readonly AyahRange[],
  no: number,
): AyahRange[] | null {
  const all = placesOf(plan.ranges);
  const share = shares(all, plan.count)[no - 1] ?? [];
  const heard = [...places, ...(plan.avoid ?? [])];
  const pools = [outside(share, heard), outside(all, heard), outside(share, places)];
  const [next] = pick(firstWithAny([...pools, outside(all, places)]), chanceOf(plan.seed, no));
  if (next === undefined || places[no - 1] === undefined) return null;
  return places.map((place, i) => (i === no - 1 ? next : place)).sort(inOrder);
}
