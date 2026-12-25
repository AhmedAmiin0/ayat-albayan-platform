import { describe, expect, it } from 'vitest';
import { parseStaffSearch } from '@/features/people/staff/records/StaffPage';
import {
  isFiltered,
  queryOf,
  usableSearch,
  withFilters,
} from '@/features/people/staff/records/StaffPage/staff-search';

const DEPARTMENT = 'f6000000-0000-4000-8000-000000000001';

describe('what the staff list keeps in its address', () => {
  it('a bare address stays bare, and a value that does not parse is dropped', () => {
    expect(parseStaffSearch({})).toEqual({});
    const broken = { q: 5, state: 'gone', papers: 'lost', department: '1', after: 'x' };
    expect(parseStaffSearch(broken)).toEqual({});
  });

  it('another filter goes back to the first page; an emptied one leaves the address', () => {
    const search = { q: 'هدى', state: 'left', after: ['a', 'b'] } as const;
    const stored = { ...search, after: [...search.after] };
    expect(withFilters(stored, { department: DEPARTMENT })).toEqual({
      q: 'هدى',
      state: 'left',
      department: DEPARTMENT,
    });
    expect(withFilters(stored, { q: '', state: 'working' })).toEqual({});
  });

  it('the last cursor walked is the page asked for', () => {
    expect(queryOf({ q: 'هدى', after: ['a', 'b'] })).toEqual({ q: 'هدى', cursor: 'b' });
    expect(queryOf({})).toEqual({});
  });

  it('a filter without its right is not sent; one with it is', () => {
    const search = { state: 'away', papers: 'ended' } as const;
    expect(usableSearch(search, () => false)).toEqual({});
    expect(usableSearch(search, () => true)).toEqual(search);
    expect(usableSearch({ state: 'left' }, () => false)).toEqual({ state: 'left' });
  });

  it('those who work now are no filter, nor is another page', () => {
    expect(isFiltered({ state: 'working', after: ['a'] })).toBe(false);
    expect(isFiltered({ department: 'none' })).toBe(true);
  });
});
