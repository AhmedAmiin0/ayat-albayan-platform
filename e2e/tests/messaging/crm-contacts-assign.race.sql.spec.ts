import { expect, test } from '@playwright/test';
import type { Sql } from 'postgres';
import type { Tx } from '../../support/core/rls';
import { withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { chatOf, dropChat, gate, secondSession } from '../../support/messaging/crm-contacts/race';

// Two people take one unassigned contact at the same moment (crm_contacts_assign with
// p_only_unassigned, migration 20261229000160): the claim locks the contact's chats in a
// statement of its own before its «no other owner» test, so the second claim waits, then sees
// the first owner and takes nothing. The lock is for no key update, so the foreign key check of
// a message insert (for key share) never waits for it. Two real sessions; committed rows,
// deleted at the end.

const PHONE = '+966500007971';

const idOf = async (sql: Sql, email: string): Promise<string> => {
  const [u] = await sql<{ id: string }[]>`select id from auth.users where email = ${email}`;
  if (!u) throw new Error(`${email} missing (global setup)`);
  return u.id;
};

const claim = async (tx: Tx, input: { contact: string; to: string }): Promise<number> => {
  const [r] = await tx<{ n: number }[]>`select count(*)::int as n from public.crm_contacts_assign(
    ${[input.contact]}::uuid[], ${input.to}::uuid, ${input.to}::uuid, true)`;
  return r?.n ?? -1;
};

test.describe('crm contacts claim race (20261229000160)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('of two claims at once the first wins and the second takes nothing', async () => {
    await withSql(async (sql) => {
      await dropChat(sql, PHONE);
      const contact = await chatOf(sql, PHONE);
      const first = await idOf(sql, USERS.admin.email);
      const other = await idOf(sql, USERS.teacher.email);
      try {
        const claimed = gate();
        const go = gate();
        const one = sql.begin(async (tx) => {
          await claim(tx, { contact, to: first });
          claimed.open();
          await go.wait;
        });
        await claimed.wait;
        let took = -1;
        const two = secondSession(async (tx) => {
          took = await claim(tx, { contact, to: other });
        });
        await two.blocked();
        go.open();
        await Promise.all([one, two.run]);
        expect(took).toBe(0);
        const [c] = await sql<{ a: string }[]>`select assignee_id as a from public.conversations
          where channel = 'whatsapp' and external_id = ${PHONE}`;
        expect(c?.a).toBe(first);
      } finally {
        await dropChat(sql, PHONE);
      }
    });
  });

  test("a claim's lock leaves a message insert's foreign key check free", async () => {
    await withSql(async (sql) => {
      await dropChat(sql, PHONE);
      const contact = await chatOf(sql, PHONE);
      const owner = await idOf(sql, USERS.admin.email);
      const other = await idOf(sql, USERS.teacher.email);
      try {
        await sql.begin((tx) => claim(tx, { contact, to: owner }));
        const claimed = gate();
        const go = gate();
        const held = sql.begin(async (tx) => {
          expect(await claim(tx, { contact, to: other })).toBe(0);
          claimed.open();
          await go.wait;
        });
        await claimed.wait;
        const check = withSql((free) =>
          free.begin(async (tx) => {
            await tx`set local lock_timeout = '1s'`;
            await tx`select 1 from public.conversations
              where channel = 'whatsapp' and external_id = ${PHONE} for key share`;
          }),
        );
        const settled = await Promise.allSettled([check]);
        go.open();
        await held;
        expect(settled.map((s) => s.status)).toEqual(['fulfilled']);
      } finally {
        await dropChat(sql, PHONE);
      }
    });
  });
});
