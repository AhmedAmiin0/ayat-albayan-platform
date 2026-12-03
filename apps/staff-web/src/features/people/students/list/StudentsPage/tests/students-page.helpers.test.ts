import { describe, expect, it } from 'vitest';
import {
  isNarrowed,
  listPageOf,
  withoutKeys,
} from '@/features/people/students/list/StudentsPage/students-page.helpers';

const page = (total: number) => ({ items: [{ id: 'a' }], total, pageSize: 25 });

describe('withoutKeys', () => {
  it('drops the given column keys and keeps the rest', () => {
    expect(withoutKeys({ code: 'x', name: 'y' }, ['code'])).toEqual({ name: 'y' });
  });

  it('reads no columns as none', () => {
    expect(withoutKeys(undefined, ['code'])).toEqual({});
  });
});

describe('isNarrowed', () => {
  it('is narrowed by a search term', () => {
    expect(isNarrowed('abc', {})).toBe(true);
  });

  it('is narrowed by a set column filter', () => {
    expect(isNarrowed('', { name: 'y' })).toBe(true);
  });

  it('is not narrowed by empty column filters or no columns', () => {
    expect(isNarrowed('', { name: '' })).toBe(false);
    expect(isNarrowed('')).toBe(false);
  });
});

describe('listPageOf', () => {
  it('has no rows, total or count before the first read', () => {
    expect(listPageOf(undefined, true)).toEqual({
      items: [],
      total: undefined,
      countText: null,
      none: false,
    });
  });

  it('puts the total in the count line', () => {
    const view = listPageOf(page(7), true);
    expect(view.items).toEqual([{ id: 'a' }]);
    expect(view.total).toBe(7);
    expect(view.countText).toContain('7');
  });

  it('is empty only with no rows and no filter', () => {
    expect(listPageOf(page(0), true).none).toBe(true);
    expect(listPageOf(page(0), false).none).toBe(false);
    expect(listPageOf(page(3), true).none).toBe(false);
  });
});
