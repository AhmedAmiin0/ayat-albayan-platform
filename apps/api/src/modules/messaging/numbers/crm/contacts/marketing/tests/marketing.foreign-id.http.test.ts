import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmContactsApp,
  switches,
  USERS,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';
import { C1 } from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.rows';

const URL = `/crm/contacts/${C1}/marketing`;
const ROUTES = [
  { method: 'GET', url: URL },
  { method: 'PUT', url: URL, body: { allowed: false } },
] as const;

describe("the marketing routes with a contact that is not the caller's", () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    switches(t, { contacts: true });
  });

  it.each(ROUTES)('$method $url: a contact the caller cannot see is 404', async (r) => {
    const res = await t.call({ ...r, token: 'sales' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'contact_not_found']);
    expect(t.contacts.visible).toHaveBeenCalledWith(USERS.sales.id, [C1]);
  });

  it.each(ROUTES)('$method $url: a teacher is refused', async (r) => {
    const res = await t.call({ ...r, token: 'teacher' });
    expect(res.statusCode).toBe(403);
    expect(t.contacts.visible).not.toHaveBeenCalled();
  });
});
