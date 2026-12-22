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
  LIST,
  PHONE,
  seen,
  TAG,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.rows';

type Token = 'admin' | 'sales' | 'teacher';
const post = (path: string, body: object, token: Token = 'admin') => ({
  method: 'POST' as const,
  url: `/crm/contacts/bulk/${path}`,
  token,
  body,
});

describe('POST /crm/contacts/bulk/*', () => {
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
    t.tags.live.mockResolvedValue(new Set([TAG]));
    t.contacts.owners.mockImplementation(async (ids: readonly string[]) => new Set(ids));
  });

  it('checks every id in ONE visibility call; an invisible id is skipped and untouched', async () => {
    t.writes.tag.mockResolvedValue([C1]);
    const res = await t.call(post('tag', { ids: [C1, C2, C3, C1], tag_id: TAG }, 'sales'));
    expect(t.contacts.visible).toHaveBeenCalledTimes(1);
    expect(t.contacts.visible).toHaveBeenCalledWith(USERS.sales.id, [C1, C2, C3]);
    expect(t.writes.tag).toHaveBeenCalledWith({ ids: [C1, C2], tag: TAG, by: USERS.sales.id });
    expect(res.json()).toEqual({
      done: [C1],
      skipped: [
        { id: C3, reason: 'not_found' },
        { id: C2, reason: 'already' },
      ],
    });
  });

  it('only invisible ids: the write gets none of them (the repo then skips the call)', async () => {
    t.contacts.visible.mockResolvedValue([]);
    const res = await t.call(post('untag', { ids: [C3], tag_id: TAG }));
    expect(res.json()).toEqual({ done: [], skipped: [{ id: C3, reason: 'not_found' }] });
    expect(t.writes.untag).toHaveBeenCalledWith({ ids: [], tag: TAG, by: USERS.admin.id });
  });

  it('an archived tag is 404 tag_not_found; tagging needs contacts.edit', async () => {
    t.tags.live.mockResolvedValue(new Set());
    expect((await t.call(post('tag', { ids: [C1], tag_id: TAG }))).json().code).toBe(
      'tag_not_found',
    );
    t.keys.set(USERS.sales.id, ['contacts.read']);
    expect((await t.call(post('tag', { ids: [C1], tag_id: TAG }, 'sales'))).statusCode).toBe(403);
  });

  it("adds each contact's numbers to today's chat list in one write", async () => {
    t.lists.one.mockResolvedValue({ id: LIST, name: 'x', count: 0, auto_rule: null });
    t.parts.phones.mockResolvedValue(new Map([[C1, [PHONE]]]));
    const res = await t.call(post('list', { ids: [C1, C2, C3], list_id: LIST }));
    expect(t.parts.phones).toHaveBeenCalledWith([C1, C2]);
    expect(t.lists.addMany).toHaveBeenCalledWith({
      ...{ listId: LIST, phones: [PHONE], by: USERS.admin.id },
    });
    expect(res.json()).toEqual({
      done: [C1],
      skipped: [
        { id: C3, reason: 'not_found' },
        { id: C2, reason: 'no_chat' },
      ],
    });
  });

  it('lists need inbox.lists and today’s staff rule; an unknown list is 404', async () => {
    expect((await t.call(post('list', { ids: [C1], list_id: LIST }))).json().code).toBe(
      'list_not_found',
    );
    t.keys.set(USERS.sales.id, ['contacts.read', 'inbox.lists']);
    const res = await t.call(post('list', { ids: [C1], list_id: LIST }, 'sales'));
    expect([res.statusCode, res.json().code]).toEqual([403, 'lists_forbidden']);
    expect(t.lists.addMany).not.toHaveBeenCalled();
  });
});
