import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmContactsApp,
  switches,
  USERS,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';
import { C1, C2, pageRow } from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.rows';

const list = (url = '/crm/contacts', token: 'admin' | 'sales' | 'teacher' = 'sales') => ({
  method: 'GET' as const,
  url,
  token,
});

describe('GET /crm/contacts and /crm/contacts/counts', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    t.keys.clear();
    switches(t, { contacts: true });
  });

  it('maps one page: type by links, channels, stage, owner named in one read', async () => {
    t.contacts.page.mockResolvedValue([
      pageRow(C1, {
        guardian_id: C2,
        lead_id: C2,
        owner_id: USERS.sales.id,
        handles: [{ channel: 'instagram', handle: 'abc' }],
        stage: 'student:active',
        student_code: 'AB-0001',
      }),
    ]);
    t.contacts.names.mockResolvedValue(new Map([[USERS.sales.id, 'سارة']]));
    const res = await t.call(list());
    expect(res.statusCode).toBe(200);
    expect(res.json().items[0]).toMatchObject({
      id: C1,
      type: 'guardian',
      channels: ['whatsapp', 'instagram'],
      stage: 'student:active',
      owner: { id: USERS.sales.id, name: 'سارة' },
    });
    expect(res.json().next_cursor).toBeNull();
    expect(t.contacts.names).toHaveBeenCalledTimes(1);
  });

  it('trims the extra row and pages by an opaque cursor the API reads back', async () => {
    t.contacts.page.mockResolvedValue([pageRow(C1), pageRow(C2, { last_contact_at: null })]);
    const first = await t.call(list('/crm/contacts?limit=1'));
    expect(first.json().items).toHaveLength(1);
    const cursor: string = first.json().next_cursor;
    expect(cursor).toEqual(expect.any(String));
    await t.call(list(`/crm/contacts?limit=1&cursor=${cursor}`));
    expect(t.contacts.page).toHaveBeenLastCalledWith(
      expect.objectContaining({ after: { at: '2026-12-20T08:00:00.000Z', id: C1 }, limit: 1 }),
    );
  });

  it('a cursor it did not write is 400 invalid_cursor', async () => {
    const res = await t.call(list('/crm/contacts?cursor=bm9wZQ'));
    expect([res.statusCode, res.json().code]).toEqual([400, 'invalid_cursor']);
  });

  it('searches names and handles, and the digits inside a number', async () => {
    await t.call(list(`/crm/contacts?q=${encodeURIComponent('055 000')}&view=unowned`));
    expect(t.contacts.page).toHaveBeenCalledWith(
      expect.objectContaining({ search: '055 000', digits: '55000', view: 'unowned' }),
    );
  });

  it('a stage or handle list this API did not write reads as nothing', async () => {
    t.contacts.page.mockResolvedValue([pageRow(C1, { stage: 'odd', handles: { x: 1 } })]);
    const res = await t.call(list());
    expect(res.json().items[0]).toMatchObject({ stage: null, handles: [], type: 'contact' });
  });

  it('counts the four built-in views', async () => {
    t.contacts.counts.mockResolvedValue({ all_count: 5, leads: 2, guardians: 1, unowned: 3 });
    const res = await t.call(list('/crm/contacts/counts'));
    expect(res.json()).toEqual({ all: 5, leads: 2, guardians: 1, unowned: 3 });
  });

  it('a teacher is refused whatever keys her role holds; nothing is read', async () => {
    expect((await t.call(list('/crm/contacts', 'teacher'))).statusCode).toBe(403);
    t.keys.set(USERS.teacher.id, ['contacts.read', 'inbox.read', 'inbox.read_all']);
    const res = await t.call(list('/crm/contacts', 'teacher'));
    expect([res.statusCode, res.json().code]).toEqual([403, 'contacts_forbidden']);
    expect(t.contacts.page).not.toHaveBeenCalled();
  });

  it('a custom role without contacts.read is 403; admin and sales are let in', async () => {
    t.keys.set(USERS.sales.id, ['inbox.read', 'contacts.edit']);
    expect((await t.call(list())).statusCode).toBe(403);
    t.keys.clear();
    expect((await t.call(list())).statusCode).toBe(200);
    expect((await t.call(list('/crm/contacts', 'admin'))).statusCode).toBe(200);
  });
});
