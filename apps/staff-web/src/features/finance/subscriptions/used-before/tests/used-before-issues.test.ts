import { describe, expect, it } from 'vitest';
import { usedBeforeIssues } from '@/features/finance/subscriptions/used-before/used-before-issues';

describe('usedBeforeIssues', () => {
  it('none at or under the max', () => {
    expect(usedBeforeIssues({ lessonsUsedBefore: 6 }, 6)).toEqual([]);
    expect(usedBeforeIssues({ lessonsUsedBefore: 0 }, 0)).toEqual([]);
  });

  it("over the server's max, under the field with the server's own code", () => {
    expect(usedBeforeIssues({ lessonsUsedBefore: 4 }, 3)).toEqual([
      { path: 'lessonsUsedBefore', message: 'used_before_too_many' },
    ]);
  });
});
