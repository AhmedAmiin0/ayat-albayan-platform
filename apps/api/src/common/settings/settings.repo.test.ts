import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { SettingsRepo } from './settings.repo';

describe('SettingsRepo', () => {
  it('reads every key and value', async () => {
    const rows = [{ key: 'sales_auto_assign', value: true }];
    const { db, argsOf } = fakeDb({ settings: [{ data: rows }] });
    const res = await new SettingsRepo(db).rows();
    expect(argsOf('settings', 'select')).toEqual(['key, value']);
    expect(res.data).toEqual(rows);
  });

  it('stamps a system write with no writer', async () => {
    const { db, argsOf } = fakeDb({ settings: [{}] });
    await new SettingsRepo(db).upsert({ key: 'comms_source', value: 'crm', actorId: null });
    expect(argsOf('settings', 'upsert')).toEqual([
      { key: 'comms_source', value: 'crm', updated_by: null },
    ]);
  });
});
