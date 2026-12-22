import { expect, test } from '@playwright/test';
import type { Sql } from 'postgres';
import { withSql } from '../../support/core/schedule';
import { conversationOf, message } from '../../support/messaging/crm-inbox/rows';

// One lock order for a chat (migration 20261229000140): the per-phone advisory lock first, then
// the conversations row. A booking holds the phone's lock (it inserted the guardian) and then
// writes its automated confirmation while the family's inbound message arrives: both commit, no
// 40P01. Two real sessions (committed rows, deleted at the end); database only, nothing sent.

const PHONE = '+966500007961';

function gate(): { wait: Promise<void>; open: () => void } {
  let open = (): void => undefined;
  const wait = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { wait, open };
}

async function cleanup(sql: Sql): Promise<void> {
  await sql`delete from public.messages where phone_e164 = ${PHONE}`;
  await sql`delete from public.thread_summaries where phone_e164 = ${PHONE}`;
  const ids = await sql<{ id: string }[]>`select contact_id as id from public.contact_identities
    where channel = 'whatsapp' and external_id = ${PHONE}`;
  await sql`delete from public.conversations where channel = 'whatsapp' and external_id = ${PHONE}`;
  await sql`delete from public.contact_identities
    where channel = 'whatsapp' and external_id = ${PHONE}`;
  await sql`delete from public.contacts where id = any(${ids.map((i) => i.id)}::uuid[])`;
}

async function waitBlocked(pid: () => number, done: () => boolean): Promise<void> {
  await withSql(async (watch) => {
    for (let i = 0; i < 200 && !done(); i += 1) {
      const [w] = await watch<{ blocked: boolean }[]>`select exists (select 1 from pg_locks
        where pid = ${pid()} and not granted) as blocked`;
      if (pid() > 0 && w?.blocked) return;
      await new Promise((r) => setTimeout(r, 25));
    }
  });
}

test.describe('crm contacts lock order (20261229000140)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a holder of the phone lock and an inbound message on one chat both commit', async () => {
    await withSql(async (sql) => {
      await cleanup(sql);
      await sql`select public.crm_contact_chat_ensure(${PHONE}, null)`;
      try {
        const held = gate();
        const go = gate();
        const first = sql.begin(async (tx) => {
          await tx`select pg_advisory_xact_lock(850, hashtext(${PHONE}))`;
          held.open();
          await go.wait;
          await message(tx, { phone: PHONE, direction: 'outbound' });
        });
        await held.wait;
        let pid = 0;
        let done = false;
        const second = withSql((other) =>
          other.begin(async (tx) => {
            const [me] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`;
            pid = me?.pid ?? 0;
            await message(tx, { phone: PHONE, direction: 'inbound' });
            done = true;
          }),
        );
        await waitBlocked(
          () => pid,
          () => done,
        );
        go.open();
        const settled = await Promise.allSettled([first, second]);
        expect(settled.map((s) => s.status)).toEqual(['fulfilled', 'fulfilled']);
        await sql.begin(async (tx) => {
          expect((await conversationOf(tx, PHONE)).status).toBe('pending');
        });
      } finally {
        await cleanup(sql);
      }
    });
  });
});
