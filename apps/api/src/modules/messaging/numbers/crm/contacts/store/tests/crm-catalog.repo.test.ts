import { describe, expect, it } from 'vitest';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CrmFieldsRepo } from '@/modules/messaging/numbers/crm/contacts/store/crm-fields.repo';
import { CrmTagsRepo } from '@/modules/messaging/numbers/crm/contacts/store/crm-tags.repo';
import { CrmViewsRepo } from '@/modules/messaging/numbers/crm/contacts/store/crm-views.repo';

const uniqueOn = (constraint: string) => ({
  error: {
    code: '23505',
    message: `duplicate key value violates unique constraint "${constraint}"`,
  },
});
const by = 'a0000000-0000-4000-8000-000000000001';
const codeOf = async (call: Promise<unknown>) => {
  const { status, body } = await answerOfRejection(call);
  return [status, body];
};

describe('the catalog repos map a taken name to its 409', () => {
  it('a tag name taken ignoring case and spaces is 409 tag_name_taken', async () => {
    const repo = new CrmTagsRepo(fakeDb({ tags: [uniqueOn('tags_name_key')] }).db);
    expect(await codeOf(repo.create({ name: 'VIP', color: 0, by }))).toEqual([
      409,
      expect.objectContaining({ code: 'tag_name_taken' }),
    ]);
    const again = new CrmTagsRepo(fakeDb({ tags: [uniqueOn('tags_name_key')] }).db);
    expect((await codeOf(again.update('t', { name: 'vip ' })))[0]).toBe(409);
  });

  it('a field name is 409 field_name_taken; a view name 409 view_name_taken', async () => {
    const fields = new CrmFieldsRepo(
      fakeDb({ custom_fields: [uniqueOn('custom_fields_name_key')] }).db,
    );
    const field = { name: 'x', kind: 'text' as const, choices: [], by };
    expect((await codeOf(fields.create(field)))[1]).toMatchObject({ code: 'field_name_taken' });
    const views = new CrmViewsRepo(
      fakeDb({ contact_views: [uniqueOn('contact_views_owner_name_key')] }).db,
    );
    const view = { owner: by, name: 'x', filters: { view: 'all' as const } };
    expect((await codeOf(views.create(view)))[1]).toMatchObject({ code: 'view_name_taken' });
  });

  it('reads a tag with its contact count; archiving stamps archived_at, never deletes', async () => {
    const row = { id: 't', name: 'VIP', color: 2, archived_at: null, members: [{ count: 3 }] };
    const { db, calls, argsOf } = fakeDb({ tags: [{ data: row }] });
    expect(await new CrmTagsRepo(db).update('t', { archived_at: '2026-12-20T00:00:00Z' })).toEqual({
      id: 't',
      name: 'VIP',
      color: 2,
      archived_at: null,
      contacts: 3,
    });
    expect(argsOf('tags', 'update')).toEqual([{ archived_at: '2026-12-20T00:00:00Z' }]);
    expect(calls.some((c) => c.method === 'delete')).toBe(false);
  });

  it('a view is only ever removed with its owner', async () => {
    const { db, calls } = fakeDb({ contact_views: [{ data: [] }] });
    expect(await new CrmViewsRepo(db).remove({ id: 'v', owner: by })).toBe(false);
    expect(calls).toContainEqual({ table: 'contact_views', method: 'eq', args: ['owner_id', by] });
  });
});
