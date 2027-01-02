import { describe, expect, it } from 'vitest';
import { examSitting } from '.';
import { places } from '../testing';

const was = { surah: 78, from: 1, to: 16 };
const sitting = {
  places: places(3),
  draw: { seed: -7, redrawn: 1, swapped: [{ no: 2, was }] },
  given: { performance: 40 },
};
const holds = (over: object): boolean => examSitting.safeParse({ ...sitting, ...over }).success;

describe('examSitting', () => {
  it('keeps the places, how they were drawn and what the examiner gave', () => {
    expect(examSitting.parse(sitting)).toEqual(sitting);
  });

  it('has no draw in an exam with numbers only', () => {
    expect(holds({ draw: null })).toBe(true);
    expect(holds({ draw: undefined })).toBe(false);
  });

  it('refuses points under 0, broken ones and those of no part', () => {
    const points = [0, -1, 0.5].map((performance) => holds({ given: { performance } }));
    expect(points).toEqual([true, false, false]);
    expect(holds({ given: { 'Not a key': 4 } })).toBe(false);
  });

  it('has one to five places, each number once', () => {
    const [first] = places(1);
    expect([[], [first], [first, first]].map((list) => holds({ places: list }))).toEqual([
      false,
      true,
      false,
    ]);
    const twice = examSitting.safeParse({ ...sitting, places: [first, first] });
    expect(twice.error?.issues.map(({ message }) => message)).toEqual(['same_place']);
  });
});
