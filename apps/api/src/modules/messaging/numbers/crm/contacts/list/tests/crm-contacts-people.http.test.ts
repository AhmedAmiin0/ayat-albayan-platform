import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmContactsApp,
  switches,
  USERS,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';

const people = (token: 'admin' | 'sales' | 'teacher' = 'sales') => ({
  method: 'GET' as const,
  url: '/crm/contacts/people',
  token,
});

describe('GET /crm/contacts/people', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    t.keys.clear();
    switches(t, { contacts: true, inbox: false });
  });

  it('lists the enabled admins and salespeople by id and name, with the inbox off', async () => {
    t.contacts.people.mockResolvedValue([
      { id: USERS.admin.id, full_name: 'مدير' },
      { id: USERS.sales.id, full_name: 'سارة' },
    ]);
    const res = await t.call(people());
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      items: [
        { id: USERS.admin.id, name: 'مدير' },
        { id: USERS.sales.id, name: 'سارة' },
      ],
    });
    expect(t.contacts.people).toHaveBeenCalledTimes(1);
  });

  it('is 404 crm_section_off while contacts are off', async () => {
    switches(t, { contacts: false, inbox: true });
    const res = await t.call(people());
    expect([res.statusCode, res.json().code]).toEqual([404, 'crm_section_off']);
    expect(t.contacts.people).not.toHaveBeenCalled();
  });

  it('needs contacts.read (403) and refuses the teacher whatever its keys', async () => {
    t.keys.set(USERS.sales.id, ['inbox.read', 'inbox.assign']);
    expect((await t.call(people())).statusCode).toBe(403);
    t.keys.set(USERS.teacher.id, ['contacts.read']);
    expect((await t.call(people('teacher'))).statusCode).toBe(403);
    expect(t.contacts.people).not.toHaveBeenCalled();
  });
});
