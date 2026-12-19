import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmInboxApp,
  ID,
  inboxOn,
  seesEverything,
  USERS,
  type CrmInboxApp,
} from '@/modules/messaging/numbers/crm/inbox/tests/crm-inbox.fakes';

const ONE = `/crm/inbox/conversations/${ID}`;

describe('read, viewing and availability', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
  });

  it('the read mark and the viewing heartbeat are the caller’s, at the server time: 204', async () => {
    for (const what of ['read', 'viewing'] as const) {
      const res = await t.call({ method: 'POST', url: `${ONE}/${what}`, token: 'teacher' });
      expect(res.statusCode).toBe(204);
      expect(t.marks[what]).toHaveBeenCalledWith({
        profile: USERS.teacher.id,
        id: ID,
        at: expect.any(String),
      });
    }
  });

  it('not on a chat the caller cannot see: 404', async () => {
    t.inbox.seers.mockResolvedValue(new Set());
    expect((await t.call({ method: 'POST', url: `${ONE}/read`, token: 'sales' })).statusCode).toBe(
      404,
    );
    expect(t.marks.read).not.toHaveBeenCalled();
  });

  it('availability is the caller’s own; a teacher may not set it', async () => {
    const res = await t.call({
      method: 'PUT',
      url: '/crm/inbox/availability',
      token: 'sales',
      body: { available: false },
    });
    expect(res.json()).toEqual({ available: false });
    expect(t.marks.availability).toHaveBeenCalledWith({
      profile: USERS.sales.id,
      available: false,
    });
    const teacher = await t.call({
      method: 'PUT',
      url: '/crm/inbox/availability',
      token: 'teacher',
      body: { available: true },
    });
    expect(teacher.statusCode).toBe(403);
  });
});
