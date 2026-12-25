import { describe, expect, it } from 'vitest';
import { packageProgress } from './package-progress';

const words = (name: string) => ({
  one: `one ${name}`,
  two: `two ${name}`,
  few: `{n} ${name}`,
  other: `{n} ${name}`,
});
const forms = { zero: 'used up', left: words('left'), over: words('over') };

// The Arabic wording of these labels is held in @ab/shared, next to the texts.
describe('packageProgress', () => {
  it('counts what is left, says when the package is used up, then what is over', () => {
    const label = (used: number): string => packageProgress(used, 8, { forms }).remainingLabel;
    expect([5, 7, 8, 9, 13].map(label)).toEqual([
      '3 left',
      'one left',
      'used up',
      'one over',
      '5 over',
    ]);
  });

  it('draws attention at two left or fewer (R-SUB-02), or at the threshold given', () => {
    const tone = (used: number, threshold?: number): string =>
      packageProgress(used, 8, { forms, ...(threshold !== undefined && { threshold }) }).tone;
    expect([5, 6, 8, 9].map((used) => tone(used))).toEqual(['neutral', 'act', 'act', 'act']);
    expect([tone(5, 3), tone(6, 1)]).toEqual(['act', 'neutral']);
  });

  it('returns the numbers it counted', () => {
    expect(packageProgress(3, 8, { forms })).toMatchObject({ used: 3, total: 8, remaining: 5 });
  });
});
