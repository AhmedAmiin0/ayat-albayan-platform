import { describe, expect, it } from 'vitest';
import { packageCancelOffered, salesPackageCancelKey } from './package-cancel';

describe('«إلغاء الباقة» of the assistant', () => {
  it("the check's query key", () => {
    expect(salesPackageCancelKey('s1')).toEqual(['sales', 'package-cancel', 's1']);
  });

  it('shows only when nothing blocks the cancel; hidden while unknown', () => {
    expect(packageCancelOffered({ subscriptionId: 's1', block: null, lessons: 0 })).toBe(true);
    for (const block of [
      'has_lessons',
      'has_payments',
      'already_cancelled',
      'has_commission',
    ] as const) {
      expect(packageCancelOffered({ subscriptionId: 's1', block, lessons: 0 })).toBe(false);
    }
    expect(packageCancelOffered(undefined)).toBe(false);
  });

  it('stays while another student shares the course: its dialog says what to do first', () => {
    const shared = { subscriptionId: 's1', block: 'course_unattributed', lessons: 3 } as const;
    expect(packageCancelOffered(shared)).toBe(true);
  });
});
