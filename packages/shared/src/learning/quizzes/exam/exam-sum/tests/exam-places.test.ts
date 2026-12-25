import { describe, expect, it } from 'vitest';
import { examSumOf } from '..';
import { readyScheme, type SchemeBody } from '../../../schemes';
import { aScheme, places, tapsOf } from '../../../testing';

describe('the places of an exam sum', () => {
  it('takes a lost place from its own part only, whichever kind stands first', () => {
    const scheme = aScheme()
      .tapsPart('second', 80)
      .kind({ key: 'soft', part: 'second' })
      .loseAfter('soft', 1)
      .build();
    const { parts } = examSumOf({
      scheme,
      places: places(4),
      taps: tapsOf({ 1: { soft: 2, helped: 1 } }),
      given: {},
    });
    expect(parts.map((part) => part.points)).toEqual([396, 60]);
  });

  it('leaves out skipped places, their taps and their share', () => {
    const { body } = readyScheme('quran_four_places');
    const sum = examSumOf({
      scheme: body,
      places: places(4, [2]),
      taps: tapsOf({ 1: { prompted: 4 }, 2: { prompted: 9 } }),
      given: { performance: 40, tajweed: 40 },
    });
    // 80 points over three places: 320 quarters are 107, 107 and 106.
    expect(sum.points).toBe(400 - 107);
    expect(sum.places.map(({ no }) => no)).toEqual([1, 3, 4]);
  });

  it('tells per place what was counted and what is lost', () => {
    const { body } = readyScheme('quran_four_places');
    const taps = tapsOf({ 1: { prompted: 4, alerted: 1 } });
    const { places: seen } = examSumOf({ scheme: body, places: places(2), taps, given: {} });
    expect(seen).toEqual([
      { no: 1, lost: true, counts: { prompted: 4, alerted: 1 }, costs: { memory: 160 } },
      { no: 2, lost: false, counts: { prompted: 0, alerted: 0 }, costs: { memory: 0 } },
    ]);
  });

  it('tells per place what it cost in each part that is marked by taps', () => {
    const { body } = readyScheme('quran_tajweed');
    const taps = tapsOf({ 1: { alerted: 1 }, 2: { tajweed: 3, prompted: 1 } });
    const { places: seen } = examSumOf({ scheme: body, places: places(2), taps, given: {} });
    expect(seen.map(({ costs }) => costs)).toEqual([
      { memory: 4, tajweed: 0 },
      { memory: 8, tajweed: 12 },
    ]);
  });

  it('lets no place cost more than its share, in a part it cannot be lost in too', () => {
    const scheme = aScheme().tapsPart('second', 80).kind({ key: 'soft', part: 'second' });
    const taps = tapsOf({ 1: { mistake: 20 }, 2: { soft: 9 } });
    const partsOf = (body: SchemeBody) =>
      examSumOf({ scheme: body, places: places(4), taps, given: {} }).parts;
    expect(partsOf(scheme.build()).map((part) => part.points)).toEqual([240, 44]);
    expect(partsOf(scheme.loseAfter('soft', 9).build()).map((part) => part.points)).toEqual([
      300, 60,
    ]);
  });
});
