import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';

// Migration 20261229000600: wa_number_secret_read_many answers what wa_number_secret_read answers
// for each number, in one call. Real database, rolled back.

interface Secret {
  number_id: string;
  name: string;
  value: string;
}

async function number(tx: Tx, phoneNumberId: string): Promise<string> {
  const [row] = await tx<{ id: string }[]>`insert into public.wa_numbers
    (label, purpose, phone_number_id) values ('e2e secrets', 'chat', ${phoneNumberId}) returning id`;
  if (!row) throw new Error('no number');
  return row.id;
}

const setSecret = (tx: Tx, id: string, [name, value]: [string, string]) =>
  tx`select public.wa_number_secret_set(${id}::uuid, ${name}, ${value})`;

const one = async (tx: Tx, id: string) =>
  (
    await tx<{ name: string; value: string }[]>`select name, value
      from public.wa_number_secret_read(${id}::uuid)`
  ).map((r) => ({ number_id: id, ...r }));

const byKey = (rows: Secret[]) =>
  [...rows].sort((a, b) => `${a.number_id}${a.name}`.localeCompare(`${b.number_id}${b.name}`));

test.describe('wa_number_secret_read_many (20261229000600)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('each number with its own values, the same as one read per number', async () => {
    await rolledBack(async (tx) => {
      const a = await number(tx, 'e2e-many-a');
      const b = await number(tx, 'e2e-many-b');
      const bare = await number(tx, 'e2e-many-c');
      await setSecret(tx, a, ['access_token', 'fake-token-a']);
      await setSecret(tx, a, ['app_secret', 'fake-secret-a']);
      await setSecret(tx, b, ['access_token', 'fake-token-b']);
      const many = await tx<Secret[]>`select number_id, name, value
        from public.wa_number_secret_read_many(${[a, b, bare]}::uuid[])`;
      const each = [...(await one(tx, a)), ...(await one(tx, b)), ...(await one(tx, bare))];
      expect(byKey(many)).toEqual(byKey(each));
      expect(many).toHaveLength(3);
    });
  });

  test('an unknown id or an empty list reads nothing; clients may not call it', async () => {
    await rolledBack(async (tx) => {
      const ghost = '00000000-0000-4000-8000-00000000dead';
      const rows = await tx`select * from public.wa_number_secret_read_many(${[ghost]}::uuid[])`;
      expect(rows).toHaveLength(0);
      const none = await tx`select * from public.wa_number_secret_read_many('{}'::uuid[])`;
      expect(none).toHaveLength(0);
      const [grant] = await tx<{ anon: boolean; authed: boolean }[]>`select
        has_function_privilege('anon', 'public.wa_number_secret_read_many(uuid[])', 'execute') as anon,
        has_function_privilege('authenticated', 'public.wa_number_secret_read_many(uuid[])',
          'execute') as authed`;
      expect(grant).toEqual({ anon: false, authed: false });
    });
  });
});
