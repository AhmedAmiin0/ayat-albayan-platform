import type { CrmFieldKind } from '@ab/shared';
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
  FIELD,
  record,
  seen,
  TAG,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.rows';

const ONE = `/crm/contacts/${C1}`;
const field = (kind: CrmFieldKind, choices: string[] = []) => ({
  ...{ id: FIELD, name: 'f', kind, choices, archived_at: null, position: 0 },
});
const put = (value: string | null) => ({
  method: 'PUT' as const,
  url: `${ONE}/fields/${FIELD}`,
  token: 'sales' as const,
  body: { value },
});

describe('PATCH /crm/contacts/:id, its tags and field values', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    switches(t, { contacts: true });
    t.contacts.visible.mockResolvedValue([seen(C1)]);
    t.contacts.contact.mockResolvedValue(record(C1));
  });

  it('renames through crm_contacts_rename (the official name wins in SQL), handles in and out', async () => {
    const body = {
      name: 'جديد',
      add_handles: [{ channel: 'messenger', handle: 'New' }],
      remove_handles: [{ channel: 'instagram', handle: 'old' }],
    };
    const res = await t.call({ method: 'PATCH', url: ONE, token: 'sales', body });
    expect(res.statusCode).toBe(200);
    expect(t.writes.rename).toHaveBeenCalledWith({ id: C1, name: 'جديد', by: USERS.sales.id });
    expect(t.writes.removeHandle).toHaveBeenCalledWith({
      contact: C1,
      handle: { channel: 'instagram', handle: 'old' },
    });
    expect(t.writes.addHandle).toHaveBeenCalledWith({
      contact: C1,
      handle: { channel: 'messenger', handle: 'new' },
    });
  });

  it('an invisible contact is 404 and nothing is written', async () => {
    t.contacts.visible.mockResolvedValue([]);
    const res = await t.call({ method: 'PATCH', url: ONE, token: 'sales', body: { name: 'x' } });
    expect([res.statusCode, res.json().code]).toEqual([404, 'contact_not_found']);
    expect(t.writes.rename).not.toHaveBeenCalled();
  });

  it('a handle held by another contact is 409 before any write; its own handle is fine', async () => {
    const handle = { channel: 'instagram' as const, handle: 'x' };
    t.writes.handleOwners.mockResolvedValue([{ ...handle, contact_id: C2 }]);
    const body = { name: 'y', add_handles: [handle] };
    const res = await t.call({ method: 'PATCH', url: ONE, token: 'sales', body });
    expect([res.statusCode, res.json().code]).toEqual([409, 'handle_taken']);
    expect(t.writes.rename).not.toHaveBeenCalled();
    t.writes.handleOwners.mockResolvedValue([{ ...handle, contact_id: C1 }]);
    t.writes.addHandle.mockResolvedValue('kept');
    expect((await t.call({ method: 'PATCH', url: ONE, token: 'sales', body })).statusCode).toBe(
      200,
    );
  });

  it('tags only with a live tag (404 tag_not_found), untags any', async () => {
    const url = `${ONE}/tags/${TAG}`;
    const missing = await t.call({ method: 'POST', url, token: 'sales' });
    expect([missing.statusCode, missing.json().code]).toEqual([404, 'tag_not_found']);
    t.tags.live.mockResolvedValue(new Set([TAG]));
    expect((await t.call({ method: 'POST', url, token: 'sales' })).statusCode).toBe(204);
    expect(t.writes.tag).toHaveBeenCalledWith({ ids: [C1], tag: TAG, by: USERS.sales.id });
    expect((await t.call({ method: 'DELETE', url, token: 'sales' })).statusCode).toBe(204);
    expect(t.writes.untag).toHaveBeenCalledWith({ ids: [C1], tag: TAG, by: USERS.sales.id });
  });

  it.each<[CrmFieldKind, string, string]>([
    ['text', ' نص ', 'نص'],
    ['number', '١٢', '12'],
    ['date', '2026-12-01', '2026-12-01'],
    ['boolean', 'نعم', 'true'],
  ])('a %s field stores the canonical text', async (kind, raw, stored) => {
    t.fields.one.mockResolvedValue(field(kind));
    expect((await t.call(put(raw))).statusCode).toBe(204);
    expect(t.writes.setValue).toHaveBeenCalledWith({
      ...{ id: C1, field: FIELD, value: stored, by: USERS.sales.id },
    });
  });

  it.each<[CrmFieldKind, string]>([
    ['number', 'abc'],
    ['date', '31/31/2026'],
    ['boolean', 'ربما'],
    ['choice', 'أخرى'],
  ])('a %s field refuses «%s» with 400 invalid_field_value', async (kind, raw) => {
    t.fields.one.mockResolvedValue(field(kind, ['حفظ', 'تجويد']));
    const res = await t.call(put(raw));
    expect([res.statusCode, res.json().code]).toEqual([400, 'invalid_field_value']);
    expect(t.writes.setValue).not.toHaveBeenCalled();
  });

  it('a choice is stored as defined; null clears; an archived field is 404', async () => {
    t.fields.one.mockResolvedValue(field('choice', ['تجويد']));
    expect((await t.call(put('تجويد'))).statusCode).toBe(204);
    expect((await t.call(put(null))).statusCode).toBe(204);
    expect(t.writes.setValue).toHaveBeenLastCalledWith(expect.objectContaining({ value: null }));
    t.fields.one.mockResolvedValue({ ...field('text'), archived_at: '2026-12-01T00:00:00Z' });
    expect((await t.call(put('x'))).json().code).toBe('field_not_found');
  });
});
