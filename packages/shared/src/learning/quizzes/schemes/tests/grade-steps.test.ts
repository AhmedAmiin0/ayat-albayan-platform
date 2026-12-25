import { describe, expect, it } from 'vitest';
import { DEFAULT_STEPS, gradeOf, gradeSteps, passedOf } from '..';

const outOf100 = (points: number) => ({ points: points * 4, out_of: 400 });

describe('gradeOf: the five words of the report', () => {
  it.each([
    [100, 'excellent'],
    [90, 'excellent'],
    [89.75, 'very_good'],
    [80, 'very_good'],
    [79.75, 'good'],
    [78, 'good'],
    [70, 'good'],
    [69.75, 'acceptable'],
    [60, 'acceptable'],
    [59.75, 'needs_review'],
    [0, 'needs_review'],
  ])('%s of 100 reads %s', (points, grade) => {
    expect(gradeOf(outOf100(points), DEFAULT_STEPS)).toBe(grade);
  });

  it('follows the steps of the scheme, not the usual ones', () => {
    const strict = { excellent: 95, very_good: 90, good: 85, acceptable: 80 };
    expect(gradeOf(outOf100(90), strict)).toBe('very_good');
  });
});

describe('gradeSteps', () => {
  it('accepts steps that fall', () => {
    expect(gradeSteps.parse(DEFAULT_STEPS)).toEqual(DEFAULT_STEPS);
  });

  it.each([
    { ...DEFAULT_STEPS, very_good: 90 },
    { ...DEFAULT_STEPS, good: 85 },
    { ...DEFAULT_STEPS, acceptable: 70 },
    { ...DEFAULT_STEPS, acceptable: 0 },
    { ...DEFAULT_STEPS, excellent: 101 },
  ])('refuses %o', (steps) => {
    expect(gradeSteps.safeParse(steps).success).toBe(false);
  });
});

describe('passedOf', () => {
  it('knows no pass without a pass mark', () => {
    expect(passedOf(outOf100(10), null)).toBeNull();
  });

  it.each([
    [80, true],
    [78, false],
  ])('%s where 80 is asked: %s', (points, passed) => {
    expect(passedOf(outOf100(points), 80)).toBe(passed);
  });
});
