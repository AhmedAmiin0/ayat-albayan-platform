import { describe, expect, it } from 'vitest';
import { familyResultView } from '..';

describe('familyResultView', () => {
  const result = { grade: 'good', points: 312, out_of: 400, passed: true };
  const holds = (over: object): boolean =>
    familyResultView.safeParse({ ...result, ...over }).success;

  it('holds what the family may see, each part or null', () => {
    expect(familyResultView.parse(result)).toEqual(result);
    expect(holds({ grade: null, points: null, out_of: null, passed: null })).toBe(true);
    expect(holds({ points: 0, out_of: 0 })).toBe(true);
  });

  it('lets nothing else through, such as what only staff may know', () => {
    expect(holds({ pass_pct: 80 })).toBe(false);
    expect(holds({ points: undefined })).toBe(false);
    expect([holds({ points: -1 }), holds({ out_of: -1 })]).toEqual([false, false]);
  });
});
