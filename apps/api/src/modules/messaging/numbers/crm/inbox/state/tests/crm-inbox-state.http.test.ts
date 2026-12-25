import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmInboxApp,
  ID,
  inboxOn,
  PHONE,
  seesEverything,
  USERS,
  type CrmInboxApp,
} from '@/modules/messaging/numbers/crm/inbox/tests/crm-inbox.fakes';

const ONE = `/crm/inbox/conversations/${ID}`;
const OWNER = 'b0000000-0000-4000-8000-000000000009';
const VIEWER = 'b0000000-0000-4000-8000-000000000008';

describe('GET /crm/inbox/conversations/:id and claim', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
    t.state.leadOwner.mockResolvedValue(OWNER);
    t.state.viewers.mockResolvedValue([VIEWER]);
    t.inbox.names.mockResolvedValue(
      new Map([
        [OWNER, 'منى'],
        [VIEWER, 'هدى'],
      ]),
    );
  });

  const heldBy = (assignee_id: string) =>
    t.state.conversation.mockResolvedValue({
      id: ID,
      channel: 'whatsapp',
      external_id: PHONE,
      status: 'open',
      assignee_id,
      snoozed_until: null,
    });

  it('answers the status, the owner, the fresh viewers but the caller, and the lead owner apart', async () => {
    const res = await t.call({ method: 'GET', url: ONE, token: 'sales' });
    expect(res.json()).toEqual({
      conversation_id: ID,
      status: 'open',
      assignee: null,
      snoozed_until: null,
      viewers: [{ id: VIEWER, name: 'هدى' }],
      lead_owner: { id: OWNER, name: 'منى' },
    });
    expect(t.state.viewers).toHaveBeenCalledWith(
      expect.objectContaining({ id: ID, except: USERS.sales.id }),
    );
    expect(t.state.leadOwner).toHaveBeenCalledWith(PHONE);
  });

  it('a teacher never gets the lead owner', async () => {
    const res = await t.call({ method: 'GET', url: ONE, token: 'teacher' });
    expect(res.json().lead_owner).toBeNull();
    expect(t.state.leadOwner).not.toHaveBeenCalled();
  });

  it.each([ONE, `${ONE}?as=teacher`])(
    'a teacher learns that a colleague holds the chat, never the name: %s',
    async (url) => {
      heldBy(OWNER);
      const token = url === ONE ? 'teacher' : 'admin';
      const res = await t.call({ method: 'GET', url, token });
      expect(res.json()).toMatchObject({ assignee: null, held: true, viewers: [] });
      expect(res.body).not.toContain('منى');
      expect(res.body).not.toContain('هدى');
      expect(t.state.viewers).not.toHaveBeenCalled();
    },
  );

  it('a teacher who holds the chat herself reads her own name', async () => {
    heldBy(USERS.teacher.id);
    t.inbox.names.mockResolvedValue(new Map([[USERS.teacher.id, 'أبرار']]));
    const res = await t.call({ method: 'GET', url: ONE, token: 'teacher' });
    const assignee = { id: USERS.teacher.id, name: 'أبرار' };
    expect(res.json()).toMatchObject({ assignee, held: false });
  });

  it.each(['admin', 'sales'] as const)('%s reads who holds it, and no `held`', async (token) => {
    heldBy(OWNER);
    const res = await t.call({ method: 'GET', url: ONE, token });
    expect(res.json().assignee).toEqual({ id: OWNER, name: 'منى' });
    expect(res.json()).not.toHaveProperty('held');
  });

  it('a chat the caller cannot see is 404 conversation_not_found, nothing read', async () => {
    t.inbox.seers.mockResolvedValue(new Set());
    const res = await t.call({ method: 'GET', url: ONE, token: 'sales' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'conversation_not_found']);
    expect(t.state.conversation).not.toHaveBeenCalled();
  });

  it('two claims at once: one 200, one 409 conversation_already_assigned', async () => {
    t.state.take.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const [a, b] = await Promise.all([
      t.call({ method: 'POST', url: `${ONE}/claim`, token: 'sales' }),
      t.call({ method: 'POST', url: `${ONE}/claim`, token: 'admin' }),
    ]);
    expect([a.statusCode, b.statusCode].sort()).toEqual([200, 409]);
    expect([a, b].find((r) => r.statusCode === 409)?.json().code).toBe(
      'conversation_already_assigned',
    );
  });

  it('claiming writes only through crm_inbox_take: never the lead owner', async () => {
    t.state.take.mockResolvedValue(true);
    await t.call({ method: 'POST', url: `${ONE}/claim`, token: 'sales' });
    expect(t.state.take).toHaveBeenCalledWith({ id: ID, profile: USERS.sales.id });
    expect(t.state.assign).not.toHaveBeenCalled();
    expect(Object.keys(t.state)).not.toContain('setLeadOwner');
  });

  it('a teacher may not claim (inbox.claim): 403', async () => {
    expect(
      (await t.call({ method: 'POST', url: `${ONE}/claim`, token: 'teacher' })).statusCode,
    ).toBe(403);
    expect(t.state.take).not.toHaveBeenCalled();
  });
});
