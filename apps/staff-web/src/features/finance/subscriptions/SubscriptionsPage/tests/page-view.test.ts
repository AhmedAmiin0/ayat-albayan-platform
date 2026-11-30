import { describe, expect, it } from 'vitest';
import {
  filterValuesOf,
  isBare,
  pageSearch,
} from '@/features/finance/subscriptions/SubscriptionsPage/page-view';

describe('filterValuesOf', () => {
  it('reads the typed filters and leaves the absent ones empty', () => {
    expect(filterValuesOf({ f_student: 'سه' })).toEqual({ student: 'سه', package: '' });
    expect(filterValuesOf({ f_package: '8' })).toEqual({ student: '', package: '8' });
  });
});

describe('isBare', () => {
  it('is bare with no packages, no status and no filter', () => {
    expect(isBare(0, {}, {})).toBe(true);
  });

  it('keeps the table for a status, a filter, packages or a list still loading', () => {
    expect(isBare(0, { status: 'active' }, {})).toBe(false);
    expect(isBare(0, {}, { student: 'x' })).toBe(false);
    expect(isBare(3, {}, {})).toBe(false);
    expect(isBare(undefined, {}, {})).toBe(false);
  });
});

describe('pageSearch', () => {
  it('drops page 1 from the URL and keeps later pages', () => {
    expect(pageSearch(1)).toEqual({ page: undefined });
    expect(pageSearch(3)).toEqual({ page: 3 });
  });
});
