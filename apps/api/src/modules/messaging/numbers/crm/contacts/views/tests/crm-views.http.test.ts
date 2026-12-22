import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmContactsApp,
  switches,
  USERS,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';
import { TAG, VIEW } from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.rows';

const URL = `/crm/contact-views/${VIEW}`;

describe('/crm/contact-views: private to whoever saved them', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    switches(t, { contacts: true });
  });

  it("lists only the caller's views and parses their stored filters", async () => {
    t.views.mine.mockResolvedValue([
      { id: VIEW, name: 'عملائي', filters: { view: 'unowned', tag: TAG } },
      { id: VIEW, name: 'قديم', filters: { odd: true } },
    ]);
    const res = await t.call({ method: 'GET', url: '/crm/contact-views', token: 'sales' });
    expect(t.views.mine).toHaveBeenCalledWith(USERS.sales.id);
    expect(res.json().items.map((v: { filters: object }) => v.filters)).toEqual([
      { view: 'unowned', tag: TAG },
      { view: 'all' },
    ]);
  });

  it('saves the filters under the caller; unknown filter keys are 400', async () => {
    t.views.create.mockResolvedValue({ id: VIEW, name: 'x', filters: { view: 'all' } });
    const body = { name: 'x', filters: { view: 'leads' } };
    expect((await t.call({ method: 'POST', url: '/crm/contact-views', body })).statusCode).toBe(
      201,
    );
    expect(t.views.create).toHaveBeenCalledWith({
      ...{ owner: USERS.admin.id, name: 'x', filters: { view: 'leads' } },
    });
    const odd = { name: 'x', filters: { owner_id: USERS.sales.id } };
    const res = await t.call({ method: 'POST', url: '/crm/contact-views', body: odd });
    expect(res.statusCode).toBe(400);
  });

  it("another person's view id is 404 view_not_found on rename and delete", async () => {
    const rename = await t.call({
      method: 'PATCH',
      url: URL,
      token: 'sales2',
      body: { name: 'y' },
    });
    expect([rename.statusCode, rename.json().code]).toEqual([404, 'view_not_found']);
    expect(t.views.rename).toHaveBeenCalledWith({ id: VIEW, owner: USERS.sales2.id }, 'y');
    const remove = await t.call({ method: 'DELETE', url: URL, token: 'sales2' });
    expect([remove.statusCode, remove.json().code]).toEqual([404, 'view_not_found']);
    t.views.remove.mockResolvedValue(true);
    expect((await t.call({ method: 'DELETE', url: URL, token: 'sales' })).statusCode).toBe(204);
  });
});
