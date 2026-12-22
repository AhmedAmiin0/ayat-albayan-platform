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
  PHONE,
  record,
  seen,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.rows';

const create = (body: object, token: 'admin' | 'sales' | 'teacher' = 'sales') => ({
  method: 'POST' as const,
  url: '/crm/contacts',
  token,
  body,
});
const IG = { channel: 'instagram', handle: '@Some.One' } as const;

describe('POST /crm/contacts', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    t.keys.clear();
    switches(t, { contacts: true });
    t.writes.create.mockResolvedValue(C1);
    t.contacts.visible.mockResolvedValue([seen(C1)]);
    t.contacts.contact.mockResolvedValue(record(C1));
    t.writes.addHandle.mockResolvedValue('added');
  });

  it('creates the contact and its handles (no «@») in one write; nothing is sent', async () => {
    const res = await t.call(create({ name: ' مريم ', phone: PHONE, handles: [IG] }));
    expect(res.statusCode).toBe(201);
    expect(t.writes.create).toHaveBeenCalledWith({
      ...{ name: 'مريم', phone: PHONE, by: USERS.sales.id, owner: null },
      handles: [{ channel: 'instagram', handle: 'some.one' }],
    });
    expect(t.writes.addHandle).not.toHaveBeenCalled();
    expect(t.push.notifyProfiles).not.toHaveBeenCalled();
    expect(res.json()).toMatchObject({ id: C1, type: 'contact' });
  });

  it('a handle another contact holds is 409 handle_taken and nothing is written', async () => {
    t.writes.handleOwners.mockResolvedValue([{ ...IG, handle: 'some.one', contact_id: C2 }]);
    const res = await t.call(create({ handles: [IG] }));
    expect([res.statusCode, res.json().code]).toEqual([409, 'handle_taken']);
    expect(t.writes.create).not.toHaveBeenCalled();
  });

  it('a number a contact, a teacher or the academy holds is 409 phone_taken, nothing written', async () => {
    t.writes.phoneTaken.mockResolvedValue(true);
    const res = await t.call(create({ phone: PHONE }));
    expect([res.statusCode, res.json().code]).toEqual([409, 'phone_taken']);
    expect(t.writes.phoneTaken).toHaveBeenCalledWith(PHONE);
    expect(t.writes.create).not.toHaveBeenCalled();
  });

  it('a non-admin needs contacts.read and inbox.read, an admin role contacts.read', async () => {
    t.keys.set(USERS.sales.id, ['contacts.edit', 'contacts.read']);
    expect((await t.call(create({ phone: PHONE }))).statusCode).toBe(403);
    t.keys.set(USERS.sales.id, ['contacts.edit', 'inbox.read']);
    expect((await t.call(create({ phone: PHONE }))).statusCode).toBe(403);
    t.keys.set(USERS.admin.id, ['contacts.edit']);
    expect((await t.call(create({ phone: PHONE }, 'admin'))).statusCode).toBe(403);
    expect(t.writes.create).not.toHaveBeenCalled();
    t.keys.set(USERS.admin.id, ['contacts.edit', 'contacts.read']);
    expect((await t.call(create({ phone: PHONE }, 'admin'))).statusCode).toBe(201);
  });

  it('needs a number or a handle (400) and contacts.edit (403)', async () => {
    expect((await t.call(create({ name: 'x' }))).statusCode).toBe(400);
    t.keys.set(USERS.sales.id, ['contacts.read']);
    expect((await t.call(create({ phone: PHONE }))).statusCode).toBe(403);
    expect(t.writes.create).not.toHaveBeenCalled();
  });

  it('an owner: yourself needs inbox.claim, another person inbox.assign', async () => {
    t.contacts.owners.mockImplementation(async (ids: readonly string[]) => new Set(ids));
    expect((await t.call(create({ phone: PHONE, owner_id: USERS.sales.id }))).statusCode).toBe(201);
    const other = await t.call(create({ phone: PHONE, owner_id: USERS.sales2.id }));
    expect([other.statusCode, other.json().code]).toEqual([403, 'assign_not_allowed']);
    const admin = await t.call(create({ phone: PHONE, owner_id: USERS.sales2.id }, 'admin'));
    expect(admin.statusCode).toBe(201);
    expect(t.writes.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ owner: USERS.sales2.id }),
    );
  });

  it('an owner who may not own a contact is 400; an owner without a number too', async () => {
    const res = await t.call(create({ phone: PHONE, owner_id: USERS.teacher.id }, 'admin'));
    expect([res.statusCode, res.json().code]).toEqual([400, 'invalid_assignee']);
    const noPhone = await t.call(create({ handles: [IG], owner_id: USERS.admin.id }, 'admin'));
    expect([noPhone.statusCode, noPhone.json().code]).toEqual([400, 'owner_needs_phone']);
    expect(t.writes.create).not.toHaveBeenCalled();
  });

  it('a teacher is refused even with contacts.edit', async () => {
    t.keys.set(USERS.teacher.id, ['contacts.read', 'contacts.edit']);
    expect((await t.call(create({ phone: PHONE }, 'teacher'))).statusCode).toBe(403);
    expect(t.writes.create).not.toHaveBeenCalled();
  });
});
