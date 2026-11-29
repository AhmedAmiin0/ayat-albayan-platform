import { describe, expect, it } from 'vitest';
import { PORTAL_REFRESH_MS, portalQueries } from './portal-api';
import { answeringCall } from '../../core/http/testing/answering-call';

describe("portalUnreadQuery («المحادثة»'s badge)", () => {
  it('reads GET /portal/students/:id/channel/unread under the portal key, every 30 s', async () => {
    const api = answeringCall({ unread: 3 });
    const q = portalQueries(api.call).portalUnreadQuery('s1');
    expect(q.queryKey).toEqual(['portal', 'students', 's1', 'channel', 'unread']);
    expect(q.refetchInterval).toBe(PORTAL_REFRESH_MS);
    await expect(q.queryFn()).resolves.toEqual({ unread: 3 });
    expect(api.reads()).toEqual([{ method: 'GET', path: '/portal/students/s1/channel/unread' }]);
  });

  it('refuses an answer that is not a count (rule 12)', async () => {
    const api = answeringCall({ unread: -1 });
    await expect(portalQueries(api.call).portalUnreadQuery('s1').queryFn()).rejects.toThrow();
  });
});
