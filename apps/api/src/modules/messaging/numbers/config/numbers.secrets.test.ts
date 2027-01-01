import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { NumbersSecrets } from './numbers.secrets';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

const ID = '00000000-0000-4000-8000-0000000000a1';

describe('NumbersSecrets (Vault RPCs)', () => {
  it('set / clear / copy call the per-number RPCs by id and name', async () => {
    const { db, argsOf } = fakeDb({
      'rpc:wa_number_secret_clear': [{ data: true }],
      'rpc:wa_number_secret_copy': [{ data: false }],
    });
    const s = new NumbersSecrets(db);
    await s.set({ id: ID, name: 'access_token' }, 'token-fake');
    expect(argsOf('rpc:wa_number_secret_set', 'rpc')?.[0]).toEqual({
      p_id: ID,
      p_name: 'access_token',
      p_value: 'token-fake',
    });
    await expect(s.clear({ id: ID, name: 'app_secret' })).resolves.toBe(true);
    await expect(s.copy({ id: ID, name: 'access_token' }, 'WA_ACCESS_TOKEN')).resolves.toBe(false);
    expect(argsOf('rpc:wa_number_secret_copy', 'rpc')?.[0]).toEqual({
      p_id: ID,
      p_name: 'access_token',
      p_key: 'WA_ACCESS_TOKEN',
    });
  });

  it('an error never carries the value', async () => {
    const { db } = fakeDb({
      'rpc:wa_number_secret_set': [
        { error: { code: '22023', message: 'invalid number secret value token-fake' } },
      ],
    });
    const err = await new NumbersSecrets(db)
      .set({ id: ID, name: 'access_token' }, 'token-fake')
      .catch((e: Error) => e);
    expect(String(err)).toContain('22023');
    expect(String(err)).not.toContain('token-fake');
  });

  it('status groups by number (no values); read keeps only the two names', async () => {
    const { db } = fakeDb({
      'rpc:wa_number_secret_status': [
        {
          data: [
            { number_id: ID, name: 'access_token', updated_at: 't1' },
            { number_id: ID, name: 'other', updated_at: 't2' },
          ],
        },
      ],
      'rpc:wa_number_secret_read': [
        {
          data: [
            { name: 'app_secret', value: 'secret-fake' },
            { name: 'x', value: 'y' },
          ],
        },
      ],
    });
    const s = new NumbersSecrets(db);
    expect((await s.status()).get(ID)).toEqual({ access_token: 't1' });
    await expect(s.read(ID)).resolves.toEqual({ app_secret: 'secret-fake' });
  });

  it("readMany: every number's values in one call, grouped by number, known names only", async () => {
    const B = '00000000-0000-4000-8000-0000000000a2';
    const { db, argsOf } = fakeDb({
      'rpc:wa_number_secret_read_many': [
        {
          data: [
            { number_id: ID, name: 'access_token', value: 'token-fake' },
            { number_id: ID, name: 'x', value: 'y' },
            { number_id: B, name: 'app_secret', value: 'secret-fake' },
          ],
        },
      ],
    });
    const s = new NumbersSecrets(db);
    const got = await s.readMany([ID, B]);
    expect(argsOf('rpc:wa_number_secret_read_many', 'rpc')?.[0]).toEqual({ p_ids: [ID, B] });
    expect(got).toEqual(
      new Map([
        [ID, { access_token: 'token-fake' }],
        [B, { app_secret: 'secret-fake' }],
      ]),
    );
  });

  it('readMany asks nothing for no numbers', async () => {
    const { db, trips } = fakeDb({});
    await expect(new NumbersSecrets(db).readMany([])).resolves.toEqual(new Map());
    expect(trips).toEqual([]);
  });
});

// Migration 20261229000600. No database runs in unit tests: this pins it (the SQL spec runs it).
const sql = readFileSync(
  join(MIGRATIONS_DIR, '20261229000600_wa_number_secret_read_many.sql'),
  'utf8',
);

describe('wa_number_secret_read_many', () => {
  it('reads only existing numbers and only their five own secret names', () => {
    expect(sql).toContain('from public.wa_numbers n');
    expect(sql).toContain('where n.id = any (p_ids)');
    for (const name of [
      'access_token',
      'app_secret',
      'evolution_token',
      'evolution_cloud_token',
      'evolution_proxy_password',
    ])
      expect(sql).toContain(`'wa_number:' || n.id::text || ':${name}'`);
  });

  it('is a service-role definer with an empty search path; clients cannot run it', () => {
    expect(sql).toContain("security definer set search_path = ''");
    expect(sql).toContain(
      'revoke execute on function public.wa_number_secret_read_many(uuid[]) from public, anon, authenticated;',
    );
    expect(sql).toContain(
      'grant execute on function public.wa_number_secret_read_many(uuid[]) to service_role;',
    );
  });
});
