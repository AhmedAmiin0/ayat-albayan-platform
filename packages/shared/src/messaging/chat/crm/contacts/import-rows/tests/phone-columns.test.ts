import { describe, expect, it } from 'vitest';
import { manyPhoneColumns } from '..';

describe('manyPhoneColumns', () => {
  it('is true only when two or more columns point at the phone', () => {
    expect(manyPhoneColumns(['name', 'phone'])).toBe(false);
    expect(manyPhoneColumns(['phone', 'note', 'phone'])).toBe(true);
    expect(manyPhoneColumns([])).toBe(false);
  });
});
