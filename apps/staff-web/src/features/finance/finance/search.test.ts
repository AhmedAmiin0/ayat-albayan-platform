import { describe, expect, it } from 'vitest';
import { invoicesList } from '@/features/finance/finance/search';

describe('invoicesList', () => {
  it('drops empty values and a direction without a sort', () => {
    expect(invoicesList({ from: '', f_student: '', dir: 'asc' })).toEqual({
      page: 1,
      sort: {},
      filters: {},
    });
  });

  it('keeps the range, the sort with its direction and the filters', () => {
    const s = {
      page: 2,
      from: '2026-01-01',
      sort: 'total',
      dir: 'desc',
      f_kind: 'makeup',
    } as const;
    expect(invoicesList(s)).toEqual({
      page: 2,
      from: '2026-01-01',
      sort: { sort: 'total', dir: 'desc' },
      filters: { kind: 'makeup' },
    });
  });
});
