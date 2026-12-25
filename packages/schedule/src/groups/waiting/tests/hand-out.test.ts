import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { handOut } from '../hand-out';

const had = (...ids: string[]) => new Set(ids);

describe('handOut: free places for the children in their order', () => {
  it('moves an earlier child to another place when only that serves the next one too', () => {
    const places = [had('c', 'd'), had('b')];
    expect([...handOut(['a', 'b'], places)]).toStrictEqual(['a', 'b']);
    expect([...handOut(['a', 'b'], [...places].reverse())]).toStrictEqual(['a', 'b']);
  });

  it('a later child never takes the place of an earlier one', () => {
    expect([...handOut(['a', 'b'], [had('b'), had('b')])]).toStrictEqual(['a']);
    expect([...handOut(['a', 'b', 'c'], [had('a'), had('a')])]).toStrictEqual(['b', 'c']);
  });
});

const CHILDREN = ['a', 'b', 'c', 'd', 'e'];

/** Every way to give out the places, so the answer is measured against all of them. */
function best(children: readonly string[], places: readonly ReadonlySet<string>[]): number {
  const [place, ...rest] = places;
  if (place === undefined) return 0;
  const given = children
    .filter((child) => !place.has(child))
    .map(
      (child) =>
        1 +
        best(
          children.filter((c) => c !== child),
          rest,
        ),
    );
  return Math.max(best(children, rest), ...given);
}

describe('handOut, for any places and any past', () => {
  it('gives out as many places as can be given, and the first child who may have one is in', async () => {
    const past = fc.subarray(CHILDREN).map((ids) => new Set(ids));
    await fc.assert(
      fc.property(fc.array(past, { maxLength: 4 }), (places) => {
        const served = handOut(CHILDREN, places);
        expect(served.size).toBe(best(CHILDREN, places));
        const first = CHILDREN.find((child) => places.some((place) => !place.has(child)));
        expect(first === undefined || served.has(first)).toBe(true);
      }),
    );
  });
});
