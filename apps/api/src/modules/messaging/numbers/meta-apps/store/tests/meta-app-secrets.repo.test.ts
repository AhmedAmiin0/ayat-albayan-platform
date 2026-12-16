import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { MetaAppSecretsRepo } from '@/modules/messaging/numbers/meta-apps/store';
import { META_APP_ID as ID } from './meta-apps.fakes';

const NUMBER = '00000000-0000-4000-8000-0000000000a1';

describe('MetaAppSecretsRepo (Vault RPCs of migration 20261217000100)', () => {
  it('set and clear call the per-app RPCs by id and name', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:wa_meta_app_secret_clear': [{ data: true }] });
    const s = new MetaAppSecretsRepo(db);
    await s.set({ id: ID, name: 'verify_token' }, 'verify-fake');
    expect(argsOf('rpc:wa_meta_app_secret_set', 'rpc')?.[0]).toEqual({
      p_id: ID,
      p_name: 'verify_token',
      p_value: 'verify-fake',
    });
    await expect(s.clear({ id: ID, name: 'app_secret' })).resolves.toBe(true);
  });

  it('an error carries its code, never the value', async () => {
    const error = { code: '22023', message: 'invalid meta app secret value token-fake' };
    const { db } = fakeDb({ 'rpc:wa_meta_app_secret_set': [{ error }] });
    const s = new MetaAppSecretsRepo(db);
    const err = await s
      .set({ id: ID, name: 'access_token' }, 'token-fake')
      .catch((e: unknown) => e);
    expect(String(err)).toContain('22023');
    expect(String(err)).not.toContain('token-fake');
  });

  it('status groups by app and keeps only the known names (no values)', async () => {
    const data = [
      { meta_app_id: ID, name: 'access_token', updated_at: 't1' },
      { meta_app_id: ID, name: 'other', updated_at: 't2' },
    ];
    const { db } = fakeDb({ 'rpc:wa_meta_app_secret_status': [{ data }] });
    expect((await new MetaAppSecretsRepo(db).status()).get(ID)).toEqual({ access_token: 't1' });
  });

  it('read takes every app in one call and groups the values by app', async () => {
    const data = [
      { meta_app_id: ID, name: 'access_token', value: 'app-token-fake' },
      { meta_app_id: ID, name: 'x', value: 'y' },
    ];
    const { db, trips, argsOf } = fakeDb({ 'rpc:wa_meta_app_secret_read': [{ data }] });
    const out = await new MetaAppSecretsRepo(db).read([ID, NUMBER]);
    expect(out.get(ID)).toEqual({ access_token: 'app-token-fake' });
    expect(argsOf('rpc:wa_meta_app_secret_read', 'rpc')?.[0]).toEqual({ p_ids: [ID, NUMBER] });
    expect(trips).toHaveLength(1);
  });

  it("numberTokens reads the numbers' own tokens in one call (null = every number)", async () => {
    const data = [{ number_id: NUMBER, value: 'own-token-fake' }];
    const { db, argsOf } = fakeDb({ 'rpc:wa_number_access_tokens': [{ data }] });
    const out = await new MetaAppSecretsRepo(db).numberTokens(null);
    expect(out.get(NUMBER)).toBe('own-token-fake');
    expect(argsOf('rpc:wa_number_access_tokens', 'rpc')?.[0]).toEqual({ p_ids: null });
  });
});
