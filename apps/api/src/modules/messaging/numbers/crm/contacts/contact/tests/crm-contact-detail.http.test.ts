import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmContactsApp,
  switches,
  USERS,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';
import {
  AT,
  C1,
  C2,
  chat,
  PHONE,
  record,
  seen,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.rows';

const URL = `/crm/contacts/${C1}`;
const NOTE = { id: C2, body: 'اتصلت بها', author_id: USERS.admin.id, created_at: AT };
const student = (id: string, status: string, created_at: string) => ({
  ...{ id, status, code: `AB-${status.length}`, created_at },
});

describe('GET /crm/contacts/:id', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    switches(t, { contacts: true, inbox: true });
    t.contacts.visible.mockResolvedValue([seen(C1, { owner_id: USERS.sales.id })]);
    t.contacts.contact.mockResolvedValue({ ...record(C1), guardian_id: C2 });
    t.parts.phones.mockResolvedValue(new Map([[C1, [PHONE]]]));
    t.parts.chats.mockResolvedValue([chat('open')]);
    t.parts.notes.mockResolvedValue([NOTE]);
    t.contacts.names.mockResolvedValue(new Map([[USERS.sales.id, 'سارة']]));
  });

  it('with the inbox on: notes newest first and each chat status, owner named', async () => {
    t.contacts.students.mockResolvedValue([
      student(C1, 'paused', '2026-01-01T00:00:00Z'),
      student(C2, 'active', '2026-02-01T00:00:00Z'),
    ]);
    const res = await t.call({ method: 'GET', url: URL, token: 'sales' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      id: C1,
      type: 'guardian',
      name_source: 'guardian',
      stage: 'student:active',
      student_code: 'AB-6',
      student_ids: [C1, C2],
      owner: { id: USERS.sales.id, name: 'سارة' },
      chats: [{ conversation_id: chat().id, phone: PHONE, status: 'open' }],
      notes: [{ id: C2, body: 'اتصلت بها' }],
    });
    expect(t.contacts.visible).toHaveBeenCalledWith(USERS.sales.id, [C1]);
  });

  it('with the inbox off: notes and status are null, the owner still shows', async () => {
    switches(t, { contacts: true, inbox: false });
    const res = await t.call({ method: 'GET', url: URL, token: 'sales' });
    expect(res.json()).toMatchObject({
      notes: null,
      chats: [{ status: null }],
      owner: { id: USERS.sales.id },
    });
    expect(t.parts.notes).not.toHaveBeenCalled();
  });

  it('without inbox.notes: notes are null and never read, the chats still show', async () => {
    t.keys.set(USERS.sales.id, ['contacts.read', 'inbox.read']);
    const res = await t.call({ method: 'GET', url: URL, token: 'sales' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ notes: null, chats: [{ status: 'open' }] });
    expect(t.parts.notes).not.toHaveBeenCalled();
    t.keys.delete(USERS.sales.id);
  });

  it('a lead names itself and takes its lead status as stage', async () => {
    t.contacts.contact.mockResolvedValue({ ...record(C1), lead_id: C2 });
    t.contacts.leadStatus.mockResolvedValue('contacted');
    const res = await t.call({ method: 'GET', url: URL });
    expect(res.json()).toMatchObject({
      type: 'lead',
      name_source: 'lead',
      stage: 'lead:contacted',
    });
  });

  it('a contact with no record is typed by hand; one the caller cannot see is 404', async () => {
    t.contacts.contact.mockResolvedValue(record(C1));
    expect((await t.call({ method: 'GET', url: URL })).json()).toMatchObject({
      type: 'contact',
      name_source: 'typed',
      stage: null,
    });
    t.contacts.visible.mockResolvedValue([]);
    const res = await t.call({ method: 'GET', url: URL });
    expect([res.statusCode, res.json().code]).toEqual([404, 'contact_not_found']);
    expect(t.contacts.contact).toHaveBeenCalledTimes(1);
  });
});
