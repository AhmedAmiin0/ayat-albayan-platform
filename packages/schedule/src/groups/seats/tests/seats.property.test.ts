import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { GroupPlaces } from '..';
import { seatRefusals } from '..';
import { aSeatAsk } from '../../testing';

const ACTS = ['hold', 'open', 'offer', 'take', 'close', 'expire', 'pay', 'pass'] as const;
type Act = (typeof ACTS)[number];

const isRefused = (places: GroupPlaces, hasOffer: boolean) =>
  seatRefusals(aSeatAsk().places(places).child({ hasOffer }).build()).length > 0;
const add = (places: GroupPlaces, over: Partial<GroupPlaces>): GroupPlaces => ({
  ...places,
  open: places.open + (over.open ?? 0),
  held: places.held + (over.held ?? 0),
  kept: places.kept + (over.kept ?? 0),
});
const ifFree = (over: Partial<GroupPlaces>) => (places: GroupPlaces) =>
  isRefused(places, false) ? places : add(places, over);

/** What each act does to the numbers, asked of the rule wherever a child wants a place. */
const DO: Record<Act, (places: GroupPlaces) => GroupPlaces> = {
  hold: ifFree({ held: 1 }),
  open: ifFree({ open: 1 }),
  offer: ifFree({ kept: 1 }),
  take: (p) => (p.kept === 0 || isRefused(p, true) ? p : add(p, { kept: -1, open: 1 })),
  close: (p) => (p.open === 0 ? p : add(p, { open: -1 })),
  expire: (p) => (p.held === 0 ? p : add(p, { held: -1 })),
  pay: (p) => (p.held === 0 ? p : add(p, { held: -1, open: 1 })),
  pass: (p) => (p.kept === 0 ? p : add(p, { kept: -1 })),
};

describe('seats of a group, for any order of acts', () => {
  it('never pass the most places, offers and held seats counted in', async () => {
    const acts = fc.array(fc.constantFrom(...ACTS), { maxLength: 80 });
    await fc.assert(
      fc.property(fc.integer({ min: 1, max: 30 }), acts, (most, steps) => {
        const empty: GroupPlaces = { least: 1, most, open: 0, held: 0, kept: 0 };
        steps.reduce((places, act) => {
          const after = DO[act](places);
          expect(after.open + after.held + after.kept).toBeLessThanOrEqual(most);
          return after;
        }, empty);
      }),
    );
  });
});
