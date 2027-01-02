import { describe, expect, it } from 'vitest';
import { drawPlaces, swapPlace } from '..';
import { juzRanges } from '../../../../../reports';
import { placesOf, type AyahRange } from '../../part';

const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7919 - 400_000);
const PART = juzRanges(30);
const ALL = placesOf(PART).map(nameOf);
const PINNED = ['81:1-20', '84:16-25', '91:1-15', '112:1-4'];

function nameOf({ surah, from, to }: AyahRange): string {
  return `${surah}:${from}-${to}`;
}
const at = (place: AyahRange): number => ALL.indexOf(nameOf(place));

describe('drawPlaces', () => {
  it('draws places of the part, each once, in mushaf order', () => {
    for (const seed of SEEDS) {
      for (const count of [1, 3, 5]) {
        const drawn = drawPlaces({ ranges: PART, count, seed }).map(at);
        expect(drawn).toHaveLength(count);
        expect(drawn.every((place) => place >= 0)).toBe(true);
        expect([...drawn].sort((a, b) => a - b)).toEqual(drawn);
        expect(new Set(drawn).size).toBe(count);
      }
    }
  });

  it('draws what it always drew: a phone of last month and the server agree', () => {
    expect(drawPlaces({ ranges: PART, count: 4, seed: 99 }).map(nameOf)).toEqual(PINNED);
  });

  it('is the same again for the same seed', () => {
    const plan = { ranges: PART, count: 4, seed: 99 };
    expect(drawPlaces(plan)).toEqual(drawPlaces(plan));
  });

  it('takes one place out of each equal share of the part, so no share is left out', () => {
    for (const seed of SEEDS) {
      const drawn = drawPlaces({ ranges: PART, count: 4, seed }).map(at);
      expect(drawn.map((place) => Math.floor((place * 4) / ALL.length))).toEqual([0, 1, 2, 3]);
    }
  });

  it('reaches every place of the part sooner or later', () => {
    const seen = SEEDS.flatMap((seed) => drawPlaces({ ranges: PART, count: 5, seed }).map(at));
    expect(new Set(seen).size).toBe(ALL.length);
  });

  it('draws fewer when the part holds fewer', () => {
    const short = [
      { surah: 114, from: 1, to: 6 },
      { surah: 113, from: 1, to: 5 },
    ];
    expect(drawPlaces({ ranges: short, count: 4, seed: 1 })).toEqual([
      { surah: 113, from: 1, to: 5 },
      { surah: 114, from: 1, to: 6 },
    ]);
    expect(drawPlaces({ ranges: [], count: 4, seed: 1 })).toEqual([]);
  });

  it('prefers places that were not heard last time, and still draws when all were', () => {
    for (const seed of SEEDS) {
      const last = drawPlaces({ ranges: PART, count: 4, seed });
      const next = drawPlaces({ ranges: PART, count: 4, seed: seed + 1, avoid: last });
      expect(next.map(at).filter((place) => last.map(at).includes(place))).toEqual([]);
    }
    const all = placesOf(PART);
    expect(drawPlaces({ ranges: PART, count: 4, seed: 3, avoid: all })).toHaveLength(4);
  });

  it.each([
    ['its first ayah', 1, 1],
    ['its last ayah', 12, 12],
    ['its middle', 5, 6],
  ])('takes a place as heard when only %s was', (_, from, to) => {
    const ranges = [{ surah: 23, from: 1, to: 25 }];
    const [first, ...rest] = placesOf(ranges);
    expect(first).toEqual({ surah: 23, from: 1, to: 12 });
    const drawn = SEEDS.flatMap((seed) =>
      drawPlaces({ ranges, count: 1, seed, avoid: [{ surah: 23, from, to }] }),
    );
    expect(new Set(drawn.map(nameOf))).toEqual(new Set(rest.map(nameOf)));
  });
});

describe('swapPlace', () => {
  it('changes one place for another of its share and keeps the rest and the order', () => {
    for (const seed of SEEDS) {
      const plan = { ranges: PART, count: 4, seed };
      const places = drawPlaces(plan);
      const swapped = swapPlace({ ...plan, seed: seed + 7 }, places, 2);
      expect(swapped?.filter((_, i) => i !== 1)).toEqual(places.filter((_, i) => i !== 1));
      expect(swapped?.[1]).not.toEqual(places[1]);
      expect(Math.floor((at(swapped?.[1] ?? { surah: 1, from: 1, to: 1 }) * 4) / ALL.length)).toBe(
        1,
      );
    }
  });

  it('takes any free place when its share has no other', () => {
    const ranges = [109, 110, 111, 112].map((surah) => ({ surah, from: 1, to: 3 }));
    const places = ranges.slice(0, 3);
    const plan = { ranges, count: 3, seed: 4 };
    expect(swapPlace(plan, places, 1)?.map(({ surah }) => surah)).toEqual([110, 111, 112]);
  });

  it('changes the last place too, and sorts inside one surah', () => {
    const ranges = [{ surah: 2, from: 1, to: 40 }];
    const [one, two, three] = placesOf(ranges);
    if (!one || !two || !three) throw new Error('three places');
    const plan = { ranges: [one, two, three], count: 1, seed: 4 };
    expect(swapPlace(plan, [two, three], 2)).toEqual([one, two]);
  });

  it('brings no place back that was drawn or swapped away before, while another is left', () => {
    const plan = { ranges: PART, count: 3, seed: 5 };
    const seen = drawPlaces(plan);
    let places = seen;
    for (let left = ALL.length - 3; left > 0; left -= 1) {
      places = swapPlace({ ...plan, avoid: seen }, places, 2) ?? [];
      const fresh = places.filter((place) => !seen.map(at).includes(at(place)));
      expect(fresh).toHaveLength(1);
      seen.push(...fresh);
    }
    expect(new Set(seen.map(at)).size).toBe(ALL.length);
    const again = swapPlace({ ...plan, avoid: seen }, places, 2);
    expect(again).toHaveLength(3);
    expect(again?.map(nameOf)).not.toEqual(places.map(nameOf));
  });

  it('has nothing to give when every place is taken or the number is wrong', () => {
    const ranges = [{ surah: 112, from: 1, to: 4 }];
    expect(swapPlace({ ranges, count: 1, seed: 4 }, ranges, 1)).toBeNull();
    const plan = { ranges: PART, count: 3, seed: 4 };
    const wrong = [4, 0, -1, 1.5].map((no) => swapPlace(plan, drawPlaces(plan), no));
    expect(wrong).toEqual([null, null, null, null]);
  });
});
