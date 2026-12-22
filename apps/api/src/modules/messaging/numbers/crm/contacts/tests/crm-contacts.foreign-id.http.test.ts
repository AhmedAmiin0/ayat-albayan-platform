import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { crmContactsApp, switches, USERS, type CrmContactsApp } from './crm-contacts.fakes';
import { C1, FIELD, TAG, VIEW } from './crm-contacts.rows';

const ONE = `/crm/contacts/${C1}`;
const CONTACT_ROUTES = [
  { method: 'GET', url: ONE },
  { method: 'PATCH', url: ONE, body: { name: 'x' } },
  { method: 'POST', url: `${ONE}/tags/${TAG}` },
  { method: 'DELETE', url: `${ONE}/tags/${TAG}` },
  { method: 'PUT', url: `${ONE}/fields/${FIELD}`, body: { value: 'x' } },
] as const;
const VIEW_ROUTES = [
  { method: 'PATCH', url: `/crm/contact-views/${VIEW}`, body: { name: 'y' } },
  { method: 'DELETE', url: `/crm/contact-views/${VIEW}` },
] as const;

describe('the contacts routes with an id that is not the caller’s', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    switches(t, { contacts: true });
    t.tags.live.mockResolvedValue(new Set([TAG]));
  });

  const nothingWritten = () => {
    for (const fn of Object.values(t.writes)) expect(fn).not.toHaveBeenCalled();
    expect(t.contacts.contact).not.toHaveBeenCalled();
  };

  it.each(CONTACT_ROUTES)('$method $url: a contact the caller cannot see is 404', async (r) => {
    const res = await t.call({ ...r, token: 'sales' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'contact_not_found']);
    expect(t.contacts.visible).toHaveBeenCalledWith(USERS.sales.id, [C1]);
    nothingWritten();
  });

  it.each(VIEW_ROUTES)("$method $url: another person's view is 404", async (r) => {
    const res = await t.call({ ...r, token: 'sales2' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'view_not_found']);
    const owner = { id: VIEW, owner: USERS.sales2.id };
    const called = [...t.views.rename.mock.calls, ...t.views.remove.mock.calls];
    expect(called.map((c) => c[0])).toEqual([owner]);
  });
});
