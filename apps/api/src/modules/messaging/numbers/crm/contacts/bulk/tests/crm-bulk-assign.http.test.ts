import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmContactsApp,
  switches,
  USERS,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';
import {
  C1,
  C2,
  C3,
  C4,
  seen,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.rows';

type Token = 'admin' | 'sales';
const post = (body: object, token: Token = 'admin') => ({
  method: 'POST' as const,
  url: '/crm/contacts/bulk/assign',
  token,
  body,
});

describe('POST /crm/contacts/bulk/assign', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    t.keys.clear();
    switches(t, { contacts: true });
    t.contacts.visible.mockResolvedValue([seen(C1), seen(C2)]);
    t.contacts.owners.mockImplementation(async (ids: readonly string[]) => new Set(ids));
  });

  it('assigning another person needs inbox.assign (sales lack it: 403)', async () => {
    const body = { ids: [C1], profile_id: USERS.admin.id };
    const res = await t.call(post(body, 'sales'));
    expect([res.statusCode, res.json().code]).toEqual([403, 'assign_not_allowed']);
    const back = await t.call(post({ ids: [C1], profile_id: null }, 'sales'));
    expect(back.statusCode).toBe(403);
    expect(t.writes.assign).not.toHaveBeenCalled();
  });

  it('a claim takes unassigned chats; an unseen id never reaches the store', async () => {
    t.writes.assign.mockResolvedValue(new Set([C1]));
    t.parts.ownedByOthers.mockResolvedValue(new Set([C2]));
    t.contacts.visible.mockResolvedValue([seen(C1), seen(C2), seen(C4)]);
    const body = { ids: [C1, C2, C3, C4], profile_id: USERS.sales.id };
    const res = await t.call(post(body, 'sales'));
    expect(t.writes.assign).toHaveBeenCalledWith({
      ...{ ids: [C1, C2, C4], to: USERS.sales.id, by: USERS.sales.id, onlyUnassigned: true },
    });
    expect(t.parts.ownedByOthers).toHaveBeenCalledWith({ ids: [C2, C4], profile: USERS.sales.id });
    expect(res.json()).toEqual({
      done: [C1],
      skipped: [
        { id: C3, reason: 'not_found' },
        { id: C2, reason: 'owned' },
        { id: C4, reason: 'already' },
      ],
    });
  });

  it('taking for yourself needs inbox.claim or inbox.assign', async () => {
    t.keys.set(USERS.sales.id, ['contacts.read', 'inbox.read']);
    const own = await t.call(post({ ids: [C1], profile_id: USERS.sales.id }, 'sales'));
    expect(own.statusCode).toBe(403);
    expect(t.writes.assign).not.toHaveBeenCalled();
  });

  it('with inbox.assign, taking for yourself is a plain assign: every chat', async () => {
    t.keys.set(USERS.sales.id, ['contacts.read', 'inbox.read', 'inbox.assign']);
    t.writes.assign.mockResolvedValue(new Set([C1]));
    const res = await t.call(post({ ids: [C1, C2], profile_id: USERS.sales.id }, 'sales'));
    expect(t.writes.assign).toHaveBeenCalledWith(
      expect.objectContaining({ ids: [C1, C2], onlyUnassigned: false }),
    );
    expect(t.parts.ownedByOthers).not.toHaveBeenCalled();
    expect(res.json()).toEqual({ done: [C1], skipped: [{ id: C2, reason: 'already' }] });
  });

  it('the admin assigns all chats of each contact; one with no chat row is no_chat', async () => {
    t.contacts.visible.mockResolvedValue([seen(C1), seen(C2, { has_chat: false })]);
    t.writes.assign.mockResolvedValue(new Set([C1]));
    const res = await t.call(post({ ids: [C1, C2], profile_id: USERS.sales.id }));
    expect(t.writes.assign).toHaveBeenCalledWith(
      expect.objectContaining({ ids: [C1], onlyUnassigned: false }),
    );
    expect(res.json()).toEqual({ done: [C1], skipped: [{ id: C2, reason: 'no_chat' }] });
  });

  it('assigning to someone who may not own a contact is 400 invalid_assignee', async () => {
    t.contacts.owners.mockResolvedValue(new Set());
    const res = await t.call(post({ ids: [C1], profile_id: USERS.teacher.id }));
    expect([res.statusCode, res.json().code]).toEqual([400, 'invalid_assignee']);
  });
});
