import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CUSTOM_COLUMNS } from './custom-config.mapper';
import { CustomConfigRepo } from './custom-config.repo';

describe('CustomConfigRepo', () => {
  it('lists every entry by key', async () => {
    const { db, argsOf } = fakeDb({ custom_config: [{ data: [] }] });
    await new CustomConfigRepo(db).list();
    expect(argsOf('custom_config', 'select')).toEqual([CUSTOM_COLUMNS]);
    expect(argsOf('custom_config', 'order')).toEqual(['key']);
  });

  it('reads the public rows only', async () => {
    const { db, argsOf } = fakeDb({ custom_config: [{ data: [] }] });
    await new CustomConfigRepo(db).publicRows();
    expect(argsOf('custom_config', 'eq')).toEqual(['is_public', true]);
  });

  it('deletes one key and returns the removed keys', async () => {
    const { db, argsOf } = fakeDb({ custom_config: [{ data: [{ key: 'promo' }] }] });
    const res = await new CustomConfigRepo(db).remove('promo');
    expect(argsOf('custom_config', 'eq')).toEqual(['key', 'promo']);
    expect(res.data).toEqual([{ key: 'promo' }]);
  });
});
