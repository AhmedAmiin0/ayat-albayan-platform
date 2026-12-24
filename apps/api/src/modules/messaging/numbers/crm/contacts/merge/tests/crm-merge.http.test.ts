import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmContactsApp,
  switches,
  USERS,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';
import { C1, C2, seen } from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.rows';

const merge = (body: object, token: 'admin' | 'sales' = 'admin') => ({
  method: 'POST' as const,
  url: '/crm/contacts/merge',
  token,
  body,
});
const BOTH = { kept_id: C1, merged_id: C2 };

describe('POST /crm/contacts/merge', () => {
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
  });

  it('merges through crm_contacts_merge: the merged id is done', async () => {
    t.writes.merge.mockResolvedValue('merged');
    const res = await t.call(merge(BOTH));
    expect(res.json()).toEqual({ done: [C2], skipped: [] });
    expect(t.contacts.visible).toHaveBeenCalledWith(USERS.admin.id, [C1, C2]);
    expect(t.writes.merge).toHaveBeenCalledWith({ kept: C1, merged: C2, by: USERS.admin.id });
  });

  it.each(['two_guardians', 'two_teachers', 'not_found', 'same'])(
    'a refusal «%s» is skipped with that reason',
    async (answer) => {
      t.writes.merge.mockResolvedValue(answer);
      expect((await t.call(merge(BOTH))).json()).toEqual({
        done: [],
        skipped: [{ id: C2, reason: answer }],
      });
    },
  );

  it('an id the caller cannot see is skipped not_found and nothing moves', async () => {
    t.contacts.visible.mockResolvedValue([seen(C1)]);
    const res = await t.call(merge(BOTH));
    expect(res.json()).toEqual({ done: [], skipped: [{ id: C2, reason: 'not_found' }] });
    expect(t.writes.merge).not.toHaveBeenCalled();
  });

  it('needs contacts.merge (sales lack it); one id twice is 400', async () => {
    expect((await t.call(merge(BOTH, 'sales'))).statusCode).toBe(403);
    expect((await t.call(merge({ kept_id: C1, merged_id: C1 }))).statusCode).toBe(400);
    expect(t.writes.merge).not.toHaveBeenCalled();
  });
});
