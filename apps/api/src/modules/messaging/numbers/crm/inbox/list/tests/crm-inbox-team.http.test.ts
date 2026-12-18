import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmInboxApp,
  inboxOn,
  seesEverything,
  USERS,
  type CrmInboxApp,
} from '@/modules/messaging/numbers/crm/inbox/tests/crm-inbox.fakes';

const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

describe('GET /crm/inbox/team', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
    t.inbox.team.mockResolvedValue([
      {
        profile_id: USERS.sales.id,
        full_name: 'سارة',
        open_count: 4,
        last_seen_at: ago(30_000),
        available: true,
      },
      {
        profile_id: USERS.admin.id,
        full_name: 'أحمد',
        open_count: 0,
        last_seen_at: ago(600_000),
        available: false,
      },
    ]);
    t.inbox.queue.mockResolvedValue({ unassigned: 2, oldest_unanswered_at: ago(60_000) });
  });

  it('online = seen within the presence window; the queue and the server time', async () => {
    const res = await t.call({ method: 'GET', url: '/crm/inbox/team' });
    const body = res.json();
    expect(body.people.map((p: { online: boolean }) => p.online)).toEqual([true, false]);
    expect(body).toMatchObject({ unassigned: 2, server_now: expect.any(String) });
  });

  it('sales and teachers may not read it (inbox.assign): 403', async () => {
    for (const token of ['sales', 'teacher'] as const)
      expect((await t.call({ method: 'GET', url: '/crm/inbox/team', token })).statusCode).toBe(403);
  });
});
