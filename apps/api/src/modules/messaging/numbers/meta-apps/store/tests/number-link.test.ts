import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { numberRow } from '@/modules/messaging/numbers/numbers.fakes';
import { numberView } from '@/modules/messaging/numbers/numbers.mapper';
import { NumbersRepo } from '@/modules/messaging/numbers/numbers.repo';
import { META_APP_ID } from './meta-apps.fakes';

const row = {
  label: 'رقم',
  purpose: 'chat' as const,
  provider: 'meta' as const,
  phone_number_id: '1000000002',
  enabled: false,
  meta_app_id: META_APP_ID,
};

describe('wa_numbers.meta_app_id on the numbers admin', () => {
  it('the view carries the link (null when unlinked)', () => {
    expect(numberView(numberRow({ meta_app_id: META_APP_ID }), new Map()).meta_app_id).toBe(
      META_APP_ID,
    );
    expect(numberView(numberRow(), new Map()).meta_app_id).toBeNull();
  });

  it('the repo reads the column and writes it as given', async () => {
    const { db, argsOf } = fakeDb({ wa_numbers: [{ data: numberRow() }] });
    await new NumbersRepo(db).insert({ row, actorId: 'a' });
    expect(String(argsOf('wa_numbers', 'select')?.[0])).toContain('meta_app_id');
    expect(argsOf('wa_numbers', 'insert')?.[0]).toMatchObject({ meta_app_id: META_APP_ID });
  });

  it('an unknown app (23503) on create or update is a 409, never a 500', async () => {
    const error = PG_ERRORS.foreignKey;
    const { db } = fakeDb({ wa_numbers: [{ error }, { error }] });
    const repo = new NumbersRepo(db);
    const created = await answerOfRejection(repo.insert({ row, actorId: 'a' }));
    const patch = { meta_app_id: META_APP_ID };
    const updated = await answerOfRejection(repo.update('id', { patch, actorId: 'a' }));
    for (const answer of [created, updated]) expect(answer.status).toBe(409);
  });
});
