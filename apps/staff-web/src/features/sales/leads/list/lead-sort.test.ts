import { leadSortFromValue, leadSortValue } from '@ab/client-core';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { leadRowTime, leadSortChoices } from './lead-sort';
import { parseLeadSearch } from '@/features/sales/leads/types';

const A = '11111111-1111-4111-8111-111111111111';

describe('lead list order + assignee (R-NFR-08, R-LEAD-05)', () => {
  it('every choice round-trips', () => {
    for (const { value } of leadSortChoices())
      expect(leadSortValue(leadSortFromValue(value))).toBe(value);
  });

  it('the URL keeps sort, dir and a valid assignee; junk dropped', () => {
    expect(parseLeadSearch({ page: '2', sort: 'source', dir: 'desc', assignee: A })).toEqual({
      page: 2,
      sort: 'source',
      dir: 'desc',
      assignee: A,
    });
    expect(parseLeadSearch({ assignee: 'none' }).assignee).toBe('none');
    expect(parseLeadSearch({ assignee: 'bob', sort: 'x' })).toEqual({ page: 1 });
  });
});

describe('the row time follows the order (UX-10)', () => {
  const row = { created_at: '2026-09-28T10:00:00Z', last_inbound_at: '2026-10-02T08:00:00Z' };

  it('the default and message orders show the last inbound message', () => {
    for (const sort of [{}, { sort: 'last_inbound' as const }, { sort: 'name' as const }])
      expect(leadRowTime(row, sort)).toEqual({
        at: row.last_inbound_at,
        label: t.leads.lastInboundAt,
      });
  });

  it('the added orders show when the lead arrived', () => {
    for (const sort of [
      { sort: 'created_at' as const },
      { sort: 'created_at' as const, dir: 'desc' as const },
    ])
      expect(leadRowTime(row, sort)).toEqual({ at: row.created_at, label: t.leads.age });
  });

  it('a lead with no inbound message shows when it arrived', () => {
    expect(leadRowTime({ ...row, last_inbound_at: null }, {})).toEqual({
      at: row.created_at,
      label: t.leads.age,
    });
  });
});
