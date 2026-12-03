import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { GoogleSettingsRepo } from '@/modules/platform/google-sync/google-settings.repo';

describe('GoogleSettingsRepo', () => {
  it('reads only the given setting keys', async () => {
    const rows = [{ key: 'google_sync_enabled', value: true }];
    const { db, argsOf } = fakeDb({ settings: [{ data: rows }] });
    const res = await new GoogleSettingsRepo(db).read(['google_sync_enabled']);
    expect(argsOf('settings', 'in')).toEqual(['key', ['google_sync_enabled']]);
    expect(res.data).toEqual(rows);
  });

  it('stamps the writer on an upsert', async () => {
    const { db, argsOf } = fakeDb({ settings: [{}] });
    await new GoogleSettingsRepo(db).upsert({ key: 'k', value: false, actorId: 'admin-1' });
    expect(argsOf('settings', 'upsert')).toEqual([
      { key: 'k', value: false, updated_by: 'admin-1' },
    ]);
  });
});
