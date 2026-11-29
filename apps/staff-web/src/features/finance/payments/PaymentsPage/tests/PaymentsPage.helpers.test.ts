import { describe, expect, it } from 'vitest';
import {
  csvRange,
  isBareEmpty,
} from '@/features/finance/payments/PaymentsPage/PaymentsPage.helpers';

describe('csvRange', () => {
  it("keeps the filter's own range", () => {
    expect(csvRange({ from: '2026-02-01', to: '2026-03-31' })).toEqual({
      from: '2026-02-01',
      to: '2026-03-31',
    });
  });

  it("starts at the first of the end day's year when no start is set", () => {
    expect(csvRange({ to: '2026-05-10' })).toEqual({ from: '2026-01-01', to: '2026-05-10' });
  });
});

describe('isBareEmpty', () => {
  it('is bare when nothing exists and no filter is set', () => {
    expect(isBareEmpty(0, {})).toBe(true);
  });

  it('keeps the table when a filter matches nothing', () => {
    expect(isBareEmpty(0, { method: 'cash' })).toBe(false);
  });

  it('is not bare while loading or with rows', () => {
    expect(isBareEmpty(undefined, {})).toBe(false);
    expect(isBareEmpty(3, {})).toBe(false);
  });
});
