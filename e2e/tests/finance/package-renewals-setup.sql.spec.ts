import { expect, test } from '@playwright/test';
import { errorCode } from '../../support/core/db-error';
import { rolledBack, type Tx } from '../../support/core/rls';
import { heldPackage, note, noteOf, rerunMigration } from '../../support/finance/package-renewals';

// Migration package_renewals: who may touch the table, and what the file leaves behind.

const LINK = 'academy_package_renewal_link_v1';
const FINISHED = 'package_finished';
const DENIED = '42501';

const code = (tx: Tx, q: () => Promise<unknown>) => tx.savepoint(q).then(() => 'ok', errorCode);

async function as(tx: Tx, role: string, sql: string): Promise<void> {
  await tx.unsafe(`set local role ${role}`);
  await tx.unsafe(sql);
  await tx`reset role`;
}

const CALLS = (sub: string) => [
  `select * from public.package_renewals`,
  `insert into public.package_renewals (subscription_id, state) values ('${sub}', 'waiting')`,
  `update public.package_renewals set state = 'waiting', why = null`,
  `delete from public.package_renewals`,
  `select public.note_finished_packages(true)`,
];

const templates = async (tx: Tx) => [
  ...(await tx`select key, meta_name, line, language, status, params, buttons, body_ar
    from public.message_templates where meta_name in (${LINK}, ${FINISHED}) order by meta_name`),
];

test.describe('the table and its template rows (migration package_renewals)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const role of ['anon', 'authenticated']) {
    test(`${role} can neither read, write nor note`, async () => {
      await rolledBack(async (tx) => {
        const { sub } = await heldPackage(tx);
        for (const sql of CALLS(sub))
          expect(await code(tx, () => as(tx, role, sql)), sql).toBe(DENIED);
      });
    });
  }

  test('the service role may do all of it', async () => {
    await rolledBack(async (tx) => {
      const { sub } = await heldPackage(tx);
      for (const sql of CALLS(sub))
        expect(await code(tx, () => as(tx, 'service_role', sql)), sql).toBe('ok');
      expect(await noteOf(tx, sub)).toMatchObject({ state: 'waiting' });
    });
  });

  test('a payment link is made by the api alone: nobody signed in inserts one', async () => {
    await rolledBack(async (tx) => {
      const insert = `insert into public.payment_links default values`;
      expect(await code(tx, () => as(tx, 'authenticated', insert))).toBe(DENIED);
      const read = `select id from public.payment_links limit 1`;
      expect(await code(tx, () => as(tx, 'authenticated', read))).toBe('ok');
      const [left] = await tx<{ n: number }[]>`select count(*)::int as n from pg_policies
        where tablename = 'payment_links' and policyname = 'payment_links_own_insert'`;
      expect(left?.n).toBe(0);
    });
  });

  test('a row is closed exactly when it has a reason', async () => {
    await rolledBack(async (tx) => {
      const { sub } = await heldPackage(tx);
      await note(tx, true);
      const set = (to: string) =>
        code(tx, () =>
          tx.unsafe(`update public.package_renewals set ${to}
          where subscription_id = '${sub}'`),
        );
      expect(await set(`state = 'closed'`)).toBe('23514');
      expect(await set(`why = 'paid'`)).toBe('23514');
      expect(await set(`state = 'sent'`)).toBe('23514');
      expect(await set(`state = 'closed', why = 'paid'`)).toBe('ok');
    });
  });

  test('what was finished before the file ran is closed, without a message', async () => {
    await rolledBack(async (tx) => {
      const { sub } = await heldPackage(tx);
      await rerunMigration(tx);
      expect(await noteOf(tx, sub)).toMatchObject({ state: 'closed', why: 'before_start' });
      await note(tx, true);
      expect(await noteOf(tx, sub)).toMatchObject({ why: 'before_start' });
    });
  });

  test('it writes both templates, on the notifications line and not sent to Meta', async () => {
    await rolledBack(async (tx) => {
      await tx`delete from public.message_templates where meta_name in (${LINK}, ${FINISHED})`;
      await rerunMigration(tx);
      const common = {
        line: 'notifications',
        language: 'ar',
        status: 'not_submitted',
        buttons: [],
      };
      expect(await templates(tx)).toEqual([
        expect.objectContaining({
          ...common,
          key: LINK,
          params: ['student_name', 'lessons', 'price', 'pay_url'],
        }),
        expect.objectContaining({ ...common, key: FINISHED, params: ['student_name'] }),
      ]);
    });
  });

  test('a second run leaves an approved row and its text alone, under any key', async () => {
    await rolledBack(async (tx) => {
      await tx`update public.message_templates
        set status = 'approved', body_ar = 'نص معتمد {{1}}' where key = ${LINK}`;
      await tx`update public.message_templates
        set status = 'approved', key = 'made_by_hand' where key = ${FINISHED}`;
      const before = await templates(tx);
      expect(before).toHaveLength(2);
      await rerunMigration(tx);
      expect(await templates(tx)).toEqual(before);
    });
  });
});
