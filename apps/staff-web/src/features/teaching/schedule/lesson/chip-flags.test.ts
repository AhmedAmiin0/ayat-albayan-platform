import { describe, expect, it } from 'vitest';
import { hasClash, hasUnpaid } from './chip-flags';

describe('hasClash', () => {
  it('is true only with at least one conflict', () => {
    expect(hasClash({ conflicts: [{}] })).toBe(true);
    expect(hasClash({ conflicts: [] })).toBe(false);
    expect(hasClash({})).toBe(false);
  });
});

describe('hasUnpaid', () => {
  it('is true when any student is unpaid', () => {
    expect(hasUnpaid({ students: [{ name: 'أ' }, { name: 'ب', unpaid: true }] })).toBe(true);
    expect(hasUnpaid({ students: [{ name: 'أ', unpaid: false }] })).toBe(false);
    expect(hasUnpaid({ students: [] })).toBe(false);
  });
});
