import { describe, expect, it } from 'vitest';
import { examSumOf } from '..';
import { chanceOf, mixedOrder } from '../../../chance';
import { READY_SCHEMES, type SchemeBody } from '../../../schemes';
import { aScheme, aTap, places } from '../../../testing';
import type { ExamTap } from '../../taps';

const RUNS = Array.from({ length: 400 }, (_, run) => run);
const SCHEMES: readonly SchemeBody[] = [
  ...READY_SCHEMES.map(({ body }) => body),
  aScheme()
    .kind({ key: 'soft', cost: 3, free: 2 })
    .kind({ key: 'hard', cost: 17, free: 1, free_per: 'place' })
    .loseAfter('soft', 2)
    .build(),
];

const STATES: readonly Parameters<typeof places>[1][] = [{}, { 1: 'skipped' }, { 2: 'waiting' }];

const drawn = <T>(items: readonly T[], chance: number): T[] => {
  const from = chance % items.length;
  return items.slice(from, from + 1);
};

/** Up to 40 taps of random kinds and places, a few of them taken back. */
const session = (run: number) => {
  const [scheme = aScheme().build()] = drawn(SCHEMES, chanceOf(run, 1));
  const count = 1 + (chanceOf(run, 2) % 5);
  const heard = places(count, count > 1 ? drawn(STATES, chanceOf(run, 3))[0] : {});
  const tap = (n: number): ExamTap =>
    aTap({
      place_no: 1 + (chanceOf(run, 4, n) % count),
      kind: drawn(scheme.kinds, chanceOf(run, 5, n))[0]?.key ?? 'mistake',
      removed_at: chanceOf(run, 6, n) % 6 === 0 ? '2026-12-24T10:09:00.000Z' : null,
    });
  const taps = Array.from({ length: chanceOf(run, 7) % 40 }, (_, n) => tap(n));
  const given = Object.fromEntries(
    scheme.parts.map(({ key }, i) => [key, chanceOf(run, 8, i) % 60]),
  );
  return { scheme, places: heard, taps, given, tap };
};

describe('any oral exam', () => {
  it('ends between 0 and the whole', () => {
    for (const run of RUNS) {
      const { points, out_of: outOf } = examSumOf(session(run));
      expect(Number.isInteger(points) && points >= 0 && points <= outOf).toBe(true);
    }
  });

  it('does not care in which order the taps were made', () => {
    for (const run of RUNS) {
      const one = session(run);
      const mixed = mixedOrder(one.taps.length, chanceOf(run, 9)).flatMap((i) =>
        one.taps.slice(i, i + 1),
      );
      expect(examSumOf({ ...one, taps: mixed })).toEqual(examSumOf(one));
    }
  });

  it('never gains by one more tap', () => {
    for (const run of RUNS) {
      const one = session(run);
      const more = { ...one, taps: [...one.taps, { ...one.tap(99), removed_at: null }] };
      expect(examSumOf(more).points).toBeLessThanOrEqual(examSumOf(one).points);
    }
  });

  it('is as before once a tap is taken back', () => {
    for (const run of RUNS) {
      const one = session(run);
      const back = { ...one.tap(98), removed_at: '2026-12-24T10:09:00.000Z' };
      expect(examSumOf({ ...one, taps: [back, ...one.taps] })).toEqual(examSumOf(one));
    }
  });
});
