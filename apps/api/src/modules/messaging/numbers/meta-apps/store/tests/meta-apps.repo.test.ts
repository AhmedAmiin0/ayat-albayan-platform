import { describe, expect, it } from 'vitest';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { MetaAppsRepo } from '@/modules/messaging/numbers/meta-apps/store';
import { META_APP_ID as ID, metaAppRow } from './meta-apps.fakes';

const ACTOR = 'a0000000-0000-4000-8000-000000000001';

describe('MetaAppsRepo (wa_meta_apps)', () => {
  it('inserts with the actor and reads explicit columns, never *', async () => {
    const { db, argsOf } = fakeDb({ wa_meta_apps: [{ data: metaAppRow() }] });
    const row = { label: 'App', app_id: '1', api_version: 'v23.0', enabled: true };
    await expect(new MetaAppsRepo(db).insert({ row, actorId: ACTOR })).resolves.toEqual(
      metaAppRow(),
    );
    expect(argsOf('wa_meta_apps', 'insert')?.[0]).toEqual({ ...row, updated_by: ACTOR });
    expect(String(argsOf('wa_meta_apps', 'select')?.[0])).not.toContain('*');
  });

  it('update answers null for a missing app', async () => {
    const { db } = fakeDb({ wa_meta_apps: [{ data: null }] });
    const patch = { label: 'New' };
    await expect(new MetaAppsRepo(db).update(ID, { patch, actorId: ACTOR })).resolves.toBeNull();
  });

  it('remove: true when deleted, false when missing', async () => {
    const { db } = fakeDb({ 'rpc:wa_meta_app_delete': [{ data: true }, { data: false }] });
    const repo = new MetaAppsRepo(db);
    await expect(repo.remove(ID)).resolves.toBe(true);
    await expect(repo.remove(ID)).resolves.toBe(false);
  });

  it('remove: a linked number (23503) is 409 meta_app_in_use', async () => {
    const error = { code: '23503', message: 'violates foreign key constraint' };
    const { db } = fakeDb({ 'rpc:wa_meta_app_delete': [{ error }] });
    const answer = await answerOfRejection(new MetaAppsRepo(db).remove(ID));
    expect(answer).toEqual({
      status: 409,
      body: expect.objectContaining({ message: 'meta_app_in_use' }),
    });
  });

  it('numbers lists the links of every number; linked filters by app', async () => {
    const link = { id: 'n1', label: 'L', enabled: true, phone_number_id: '1', meta_app_id: ID };
    const { db, argsOf } = fakeDb({ wa_numbers: [{ data: [link] }, { data: [link] }] });
    const repo = new MetaAppsRepo(db);
    await expect(repo.numbers()).resolves.toEqual([link]);
    await expect(repo.linked(ID)).resolves.toEqual([link]);
    expect(argsOf('wa_numbers', 'eq')).toEqual(['meta_app_id', ID]);
  });
});
