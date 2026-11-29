import { describe, expect, it } from 'vitest';
import {
  sortFromTable,
  withFilterValue,
} from '@/features/finance/teacher-earnings/payments/PaymentsHistory/PaymentsHistory.helpers';

describe('withFilterValue', () => {
  it('adds a trimmed value', () => {
    expect(withFilterValue({}, 'method', '  cash ')).toEqual({ method: 'cash' });
  });

  it('replaces the value of the same key and keeps the others', () => {
    expect(withFilterValue({ method: 'cash', note: 'x' }, 'method', 'bank')).toEqual({
      note: 'x',
      method: 'bank',
    });
  });

  it('drops the key for a blank value', () => {
    expect(withFilterValue({ method: 'cash', note: 'x' }, 'method', '   ')).toEqual({ note: 'x' });
  });
});

describe('sortFromTable', () => {
  it('clears the sort without a key', () => {
    expect(sortFromTable({ dir: 'desc' })).toEqual({});
  });

  it('keeps the key and the direction', () => {
    expect(sortFromTable({ key: 'paid_at', dir: 'desc' })).toEqual({
      sort: 'paid_at',
      dir: 'desc',
    });
  });

  it('leaves out a missing direction', () => {
    expect(sortFromTable({ key: 'paid_at' })).toEqual({ sort: 'paid_at' });
  });
});
