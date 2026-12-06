import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { testApp } from './test-app';

let h: Awaited<ReturnType<typeof testApp>>;

beforeAll(async () => {
  h = await testApp();
});
afterAll(() => h.app.close());
beforeEach(() => vi.clearAllMocks());

const counts = (url: string, token: 'admin' | 'teacher' = 'admin') =>
  h.call({ method: 'GET', url, token });

describe('GET /leads/status-counts', () => {
  it('answers the count of each status under the filters', async () => {
    h.counts.statusCounts.mockResolvedValue([{ status: 'new', n: 3 }]);
    const res = await counts('/leads/status-counts?source=referral&q=Sara&status=new');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([{ status: 'new', n: 3 }]);
    expect(h.counts.statusCounts).toHaveBeenCalledWith({ source: 'referral', q: 'Sara' });
  });

  it('refuses an unknown source before reading', async () => {
    expect((await counts('/leads/status-counts?source=tv')).statusCode).toBe(400);
    expect(h.counts.statusCounts).not.toHaveBeenCalled();
  });

  it('is closed to a role without leads.read', async () => {
    expect((await counts('/leads/status-counts', 'teacher')).statusCode).toBe(403);
  });
});
