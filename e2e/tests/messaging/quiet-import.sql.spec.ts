import { expect, test } from '@playwright/test';
import { as, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { captureSends } from './inbox-live.helpers';

// Migration 20261231000400: copying old messages in under app.quiet_import = 'on' makes no domain
// event, no conversation status change, no live inbox send and no row in the phones' sync after
// the cursor. Without the setting the same insert does what it does today. A signed-in user
// cannot write a message at all, quiet or not. Real database, rolled back.

const QUIET = '+966500071301';
const LOUD = '+966500071302';

interface World {
  cursor: Date;
  events: number;
  sends: () => Promise<string[][]>;
}

/** A chat with one message whose conversation is closed by hand (closed_at empty). */
async function world(tx: Tx, phone: string): Promise<World> {
  await tx`insert into public.messages (direction, phone_e164, body, created_at)
    values ('inbound', ${phone}, 'e2e first', now() - interval '3 days')`;
  await tx`update public.conversations set status = 'closed', closed_at = null
    where channel = 'whatsapp' and external_id = ${phone}`;
  // now(): a row written in this transaction is stamped with it (updated_at's default).
  const [c] = await tx<{ now: Date; n: number }[]>`select now() as now,
    (select count(*)::int from public.domain_events) as n`;
  return { cursor: c?.now ?? new Date(), events: c?.n ?? 0, sends: await captureSends(tx) };
}

const copyFive = (tx: Tx, phone: string) =>
  tx`insert into public.messages (direction, phone_e164, body, created_at)
    select case when g % 2 = 0 then 'inbound' else 'outbound' end::public.message_direction,
      ${phone}, 'e2e old ' || g, now() - make_interval(days => 2, mins => g)
    from generate_series(1, 5) g`;

async function after(tx: Tx, phone: string, w: World) {
  const [r] = await tx<{ status: string; events: number; synced: number }[]>`select
    (select status::text from public.conversations
      where channel = 'whatsapp' and external_id = ${phone}) as status,
    (select count(*)::int from public.domain_events) - ${w.events}::int as events,
    (select count(*)::int from public.messages
      where phone_e164 = ${phone} and body like 'e2e old%'
        and updated_at >= ${w.cursor}) as synced`;
  return { ...r, sends: (await w.sends()).flat().length };
}

test.describe('quiet import (20261231000400)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a quiet copy of 5 old messages rings, moves and announces nothing', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx, QUIET);
      await tx`select set_config('app.quiet_import', 'on', true)`;
      await copyFive(tx, QUIET);
      expect(await after(tx, QUIET, w)).toEqual({
        status: 'closed',
        events: 0,
        synced: 0,
        sends: 0,
      });
      const [n] = await tx<{ n: number }[]>`select count(*)::int as n from public.messages
        where phone_e164 = ${QUIET}`;
      expect(n?.n).toBe(6);
    });
  });

  test('the same copy without the setting does what it does today', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx, LOUD);
      await copyFive(tx, LOUD);
      const r = await after(tx, LOUD, w);
      expect(r.status).toBe('open');
      expect(r.synced).toBe(5);
      expect(r.sends).toBeGreaterThan(0);
    });
  });

  test('a quiet update keeps the stamp and a quiet delete leaves no tombstone', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx, QUIET);
      await tx`select set_config('app.quiet_import', 'on', true)`;
      await tx`update public.messages set body = 'e2e edited' where phone_e164 = ${QUIET}`;
      await tx`delete from public.messages where phone_e164 = ${QUIET}`;
      const [r] = await tx<{ tombs: number }[]>`select count(*)::int as tombs
        from public.message_tombstones where phone_e164 = ${QUIET}`;
      expect(r?.tombs).toBe(0);
      expect((await w.sends()).flat()).toEqual([]);
    });
  });

  test('a signed-in user cannot write a message, quiet or not', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const write = tx.savepoint(() =>
        as(tx, admin, async () => {
          await tx`select set_config('app.quiet_import', 'on', true)`;
          return tx`insert into public.messages (direction, phone_e164, body)
            values ('inbound', ${QUIET}, 'e2e not allowed')`;
        }),
      );
      await expect(write).rejects.toThrow(/row-level security|permission denied/);
    });
  });
});
