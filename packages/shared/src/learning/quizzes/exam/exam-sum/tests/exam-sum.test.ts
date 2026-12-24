import { describe, expect, it } from 'vitest';
import { examSum, examSumOf, finishRefusal } from '..';
import { readyScheme, type SchemeBody } from '../../../schemes';
import { aScheme, places, tapsOf } from '../../../testing';

const points = (scheme: SchemeBody, taps = tapsOf({}), given = {}): number =>
  examSumOf({ scheme, places: places(4), taps, given }).points / 4;

describe('examSumOf with the ready schemes', () => {
  it('basic: two off for a mistake, one off for help', () => {
    const { body } = readyScheme('basic');
    expect(points(body)).toBe(100);
    expect(points(body, tapsOf({ 1: { mistake: 2 }, 3: { helped: 3 } }))).toBe(93);
  });

  it('quran_basic: the first alert of the exam is free, half a point for tajweed', () => {
    const { body } = readyScheme('quran_basic');
    const taps = tapsOf({ 1: { prompted: 3, tajweed: 1 }, 2: { alerted: 1 }, 4: { alerted: 1 } });
    expect(points(body, taps)).toBe(92.5);
  });

  it('quran_tajweed: tajweed takes from its own ten points only', () => {
    const { body } = readyScheme('quran_tajweed');
    const sum = examSumOf({
      scheme: body,
      places: places(4),
      taps: tapsOf({ 2: { tajweed: 14, prompted: 1 } }),
      given: {},
    });
    expect(sum.parts.map((part) => part.points)).toEqual([88 * 4, 0]);
    expect(sum).toMatchObject({ points: 88 * 4, out_of: 400 });
  });

  it('quran_four_places: a lost place costs its quarter, more alerts never cost more than that', () => {
    const { body } = readyScheme('quran_four_places');
    const given = { performance: 40, tajweed: 36 };
    expect(points(body, tapsOf({ 1: { prompted: 3 } }), given)).toBe(93);
    expect(points(body, tapsOf({ 1: { prompted: 4 } }), given)).toBe(79);
    expect(points(body, tapsOf({ 1: { prompted: 4 }, 2: { alerted: 25 } }), given)).toBe(59);
    expect(points(body, tapsOf({ 1: { prompted: 4, alerted: 25 } }), given)).toBe(79);
  });

  it('quran_young: three prompts are free, alerts cost nothing', () => {
    const { body } = readyScheme('quran_young');
    expect(points(body, tapsOf({ 1: { prompted: 2, alerted: 9 }, 2: { prompted: 2 } }))).toBe(99);
  });
});

describe('examSumOf', () => {
  it('never goes under 0', () => {
    expect(points(readyScheme('basic').body, tapsOf({ 1: { mistake: 80 } }))).toBe(0);
  });

  it('gives free taps to the places in their order', () => {
    const lossy = aScheme().kind({ key: 'soft', free: 2 }).loseAfter('soft', 3).build();
    const taps = tapsOf({ 1: { soft: 1 }, 2: { soft: 3 } });
    expect(points(lossy, taps)).toBe(98);
    expect(points(lossy, [...taps].reverse())).toBe(98);
    // A lost place still uses up the free taps, else losing it would help the next one.
    expect(points(lossy, tapsOf({ 1: { soft: 4 }, 2: { soft: 1 } }))).toBe(74);
  });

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

  it('counts free taps anew in each place when the scheme says so', () => {
    const scheme = aScheme().kind({ key: 'soft', free: 2, free_per: 'place' }).build();
    expect(points(scheme, tapsOf({ 1: { soft: 3 }, 2: { soft: 3 }, 3: { soft: 1 } }))).toBe(98);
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
      { no: 1, lost: true, counts: { prompted: 4, alerted: 1 } },
      { no: 2, lost: false, counts: { prompted: 0, alerted: 0 } },
    ]);
  });

  it('ignores a tap that was taken back and one of a kind the scheme does not know', () => {
    const [tap] = tapsOf({ 1: { mistake: 1 } });
    const back = tap
      ? [
          { ...tap, removed_at: tap.made_at },
          { ...tap, kind: 'other' },
        ]
      : [];
    expect(points(readyScheme('basic').body, back)).toBe(100);
  });

  it('keeps what the examiner gave inside the part, and says what is still open', () => {
    const { body } = readyScheme('quran_four_places');
    const plan = { scheme: body, places: places(4), taps: [] };
    expect(examSumOf({ ...plan, given: { performance: 90, tajweed: 0 } }).points).toBe(360);
    const open = examSumOf({ ...plan, given: { tajweed: 40 } });
    expect(open.parts.map((part) => part.points)).toEqual([320, null, 40]);
    expect(open.points).toBe(360);
    expect(examSum.parse(open)).toEqual(open);
  });
});

describe('finishRefusal', () => {
  const { body } = readyScheme('quran_four_places');
  const given = { performance: 40, tajweed: 40 };
  const refusal = (skipped: number[], parts: Record<string, number>) =>
    finishRefusal(examSumOf({ scheme: body, places: places(2, skipped), taps: [], given: parts }));

  it('needs one heard place and every part of the examiner', () => {
    expect(refusal([1], given)).toBeNull();
    expect(refusal([1, 2], given)).toBe('no_place_heard');
    expect(refusal([], { performance: 40 })).toBe('part_missing');
  });

  it('is worth nothing when no place was heard', () => {
    const sum = examSumOf({ scheme: body, places: places(2, [1, 2]), taps: [], given });
    expect(sum.parts.map((part) => part.points)).toEqual([0, 40, 40]);
  });
});
