import type { CrmFieldKind } from '@ab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { conflict } from '@/common/http/errors';
import {
  crmContactsApp,
  switches,
  USERS,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';
import { FIELD, TAG } from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.rows';

const tag = { id: TAG, name: 'VIP', color: 1, archived_at: null, contacts: 2 };
const field = (kind: CrmFieldKind = 'choice', choices = ['أ']) => ({
  ...{ id: FIELD, name: 'المستوى', kind, choices, archived_at: null, position: 0 },
});
type Token = 'admin' | 'sales' | 'teacher';
const req = (
  method: 'GET' | 'POST' | 'PATCH',
  url: string,
  more: { body?: object; token?: Token },
) => ({
  method,
  url,
  token: more.token ?? 'admin',
  ...(more.body ? { body: more.body } : {}),
});

describe('/crm/tags and /crm/fields', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    switches(t, { contacts: true });
  });

  it('lists tags with their counts and archived flag for contacts.read', async () => {
    t.tags.all.mockResolvedValue([tag, { ...tag, archived_at: '2026-12-01T00:00:00Z' }]);
    const res = await t.call(req('GET', '/crm/tags', { token: 'sales' }));
    expect(res.json().items.map((x: { archived: boolean }) => x.archived)).toEqual([false, true]);
    expect((await t.call(req('GET', '/crm/tags', { token: 'teacher' }))).statusCode).toBe(403);
  });

  it('creating, renaming or archiving a tag needs tags.manage; a taken name is 409', async () => {
    const body = { name: 'VIP' };
    expect((await t.call(req('POST', '/crm/tags', { body, token: 'sales' }))).statusCode).toBe(403);
    t.tags.create.mockRejectedValue(conflict('tag_name_taken'));
    const taken = await t.call(req('POST', '/crm/tags', { body }));
    expect([taken.statusCode, taken.json().code]).toEqual([409, 'tag_name_taken']);
    t.tags.update.mockResolvedValue(tag);
    const url = `/crm/tags/${TAG}`;
    expect((await t.call(req('PATCH', url, { body: { archived: true } }))).statusCode).toBe(200);
    expect(t.tags.update).toHaveBeenCalledWith(TAG, { archived_at: expect.any(String) });
    t.tags.update.mockResolvedValue(null);
    expect((await t.call(req('PATCH', url, { body: { name: 'x' } }))).json().code).toBe(
      'tag_not_found',
    );
  });

  it('a field needs fields.manage; its kind never changes; old choices stay', async () => {
    const url = `/crm/fields/${FIELD}`;
    const body = { name: 'x', kind: 'text' };
    expect((await t.call(req('POST', '/crm/fields', { body, token: 'sales' }))).statusCode).toBe(
      403,
    );
    t.fields.one.mockResolvedValue(field());
    t.fields.update.mockResolvedValue(field());
    await t.call(req('PATCH', url, { body: { name: 'y', kind: 'number' } }));
    expect(t.fields.update).toHaveBeenCalledWith(FIELD, { name: 'y' });
    const removed = await t.call(req('PATCH', url, { body: { choices: ['ب'] } }));
    expect([removed.statusCode, removed.json().code]).toEqual([400, 'choices_removed']);
    t.fields.one.mockResolvedValue(field('text', []));
    const kind = await t.call(req('PATCH', url, { body: { choices: ['ب'] } }));
    expect(kind.json().code).toBe('choices_kind');
  });

  it('renaming a field that is not a choice field accepts an empty choices list', async () => {
    t.fields.one.mockResolvedValue(field('text', []));
    t.fields.update.mockResolvedValue({ ...field('text', []), name: 'الهاتف الثاني' });
    const url = `/crm/fields/${FIELD}`;
    const res = await t.call(req('PATCH', url, { body: { name: 'الهاتف الثاني', choices: [] } }));
    expect(res.statusCode).toBe(200);
    expect(t.fields.update).toHaveBeenCalledWith(FIELD, { name: 'الهاتف الثاني' });
    t.fields.one.mockResolvedValue(field());
    const emptied = await t.call(req('PATCH', url, { body: { choices: [] } }));
    expect([emptied.statusCode, emptied.json().code]).toEqual([400, 'choices_removed']);
  });

  it('a field name taken is 409 field_name_taken; a choice field needs choices (400)', async () => {
    t.fields.create.mockRejectedValue(conflict('field_name_taken'));
    const res = await t.call(req('POST', '/crm/fields', { body: { name: 'x', kind: 'text' } }));
    expect([res.statusCode, res.json().code]).toEqual([409, 'field_name_taken']);
    const bad = await t.call(req('POST', '/crm/fields', { body: { name: 'x', kind: 'choice' } }));
    expect(bad.statusCode).toBe(400);
    expect(t.fields.create).toHaveBeenCalledTimes(1);
  });

  it('admin creates a tag by its own id; reads list for sales', async () => {
    t.tags.create.mockResolvedValue(tag);
    const res = await t.call(req('POST', '/crm/tags', { body: { name: ' VIP ' } }));
    expect(res.statusCode).toBe(201);
    expect(t.tags.create).toHaveBeenCalledWith({ name: 'VIP', color: 0, by: USERS.admin.id });
    t.fields.all.mockResolvedValue([field()]);
    expect((await t.call(req('GET', '/crm/fields', { token: 'sales' }))).json().items).toHaveLength(
      1,
    );
  });
});
