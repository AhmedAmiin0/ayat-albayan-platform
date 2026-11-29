import { describe, expect, it } from 'vitest';
import {
  categoryOptions,
  csvParams,
} from '@/features/finance/expenses/ExpensesPage/ExpensesPage.helpers';

const row = (category: string) => ({ category });

describe('csvParams', () => {
  it('asks for the year in the year view', () => {
    expect(csvParams(true, '2026-03')).toEqual({ year: '2026' });
  });

  it('asks for the month otherwise', () => {
    expect(csvParams(false, '2026-03')).toEqual({ month: '2026-03' });
  });
});

describe('categoryOptions', () => {
  it('lists each category name once, in row order', () => {
    const name = (key: string) => key.toUpperCase();
    expect(categoryOptions([row('rent'), row('ads'), row('rent')], name)).toEqual([
      { value: 'RENT', label: 'RENT' },
      { value: 'ADS', label: 'ADS' },
    ]);
  });

  it('offers nothing for an empty month', () => {
    expect(categoryOptions([], (key) => key)).toEqual([]);
  });
});
