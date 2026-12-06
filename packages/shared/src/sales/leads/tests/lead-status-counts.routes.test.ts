import { describe, expect, it } from 'vitest';
import { leadReadRoutes as routes } from '../leads.routes';

const { statusCounts } = routes;

describe('GET /leads/status-counts', () => {
  it('keeps the toolbar filters and drops the status, paging and sort', () => {
    const query = { source: 'referral', q: '055', assignee: 'none' };
    const extra = { status: 'new', page: '2', sort: 'name' };
    expect(statusCounts.query.parse({ ...query, ...extra })).toEqual(query);
    expect(statusCounts.query.parse({})).toEqual({});
  });

  it('refuses an unknown source or assignee', () => {
    for (const query of [{ source: 'tv' }, { assignee: 'me' }])
      expect(statusCounts.query.safeParse(query).success).toBe(false);
  });

  it('answers a count per status', () => {
    const counts = [
      { status: 'new', n: 4 },
      { status: 'lost', n: 0 },
    ];
    expect(statusCounts.response.parse(counts)).toEqual(counts);
  });

  it('refuses an unknown status or a negative or fractional count', () => {
    const bad = [{ status: 'gone', n: 1 }, { status: 'new', n: -1 }, { status: 'new', n: 1.5 }];
    for (const row of bad) expect(statusCounts.response.safeParse([row]).success).toBe(false);
  });
});
