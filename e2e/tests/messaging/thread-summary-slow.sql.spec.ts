import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { planOf } from '../../support/messaging/crm-contacts/load';

// Migrations 20261231000200, 300: a slow-lane row never becomes a chat's newest message while
// another row exists; an inbound or staff row after it is the newest, as today. The newest-row
// read still walks messages_phone_idx. Real database, rolled back.

const A = '+966500071101';
const B = '+966500071102';

interface Row {
  phone: string;
  dir: 'inbound' | 'outbound';
  mins: number;
  slow?: boolean;
}

const insert = async (tx: Tx, row: Row): Promise<string> => {
  const lane = row.slow ? 'slow' : null;
  const kind = row.slow ? 'broadcast' : null;
  const [m] = await tx<{ id: string }[]>`insert into public.messages
    (direction, phone_e164, body, created_at, send_lane, origin_kind)
    values (${row.dir}::public.message_direction, ${row.phone}, 'e2e slow',
      now() - make_interval(mins => ${row.mins}), ${lane}, ${kind}) returning id`;
  if (!m) throw new Error('no message');
  return m.id;
};

const lastOf = async (tx: Tx, phone: string) => {
  const [s] = await tx<{ id: string; at: Date }[]>`select last_message_id as id,
    last_message_at as at from public.thread_summaries where phone_e164 = ${phone}`;
  return s?.id;
};

test.describe('thread summary leaves out the slow lane (20261231000200, 300)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a newer slow row does not lift the chat; alone it is the newest', async () => {
    await rolledBack(async (tx) => {
      const inbound = await insert(tx, { phone: A, dir: 'inbound', mins: 30 });
      await insert(tx, { phone: A, dir: 'outbound', mins: 5, slow: true });
      expect(await lastOf(tx, A)).toBe(inbound);
      const only = await insert(tx, { phone: B, dir: 'outbound', mins: 5, slow: true });
      expect(await lastOf(tx, B)).toBe(only);
    });
  });

  test('an inbound or staff row after a slow one is the newest, as today', async () => {
    await rolledBack(async (tx) => {
      await insert(tx, { phone: A, dir: 'inbound', mins: 30 });
      await insert(tx, { phone: A, dir: 'outbound', mins: 10, slow: true });
      const reply = await insert(tx, { phone: A, dir: 'inbound', mins: 1 });
      expect(await lastOf(tx, A)).toBe(reply);
    });
  });

  test("a slow row's tick or lane change keeps the summary a full refresh makes", async () => {
    await rolledBack(async (tx) => {
      const inbound = await insert(tx, { phone: A, dir: 'inbound', mins: 30 });
      const slow = await insert(tx, { phone: A, dir: 'outbound', mins: 5, slow: true });
      await tx`update public.messages set status = 'sent', sent_at = now() where id = ${slow}`;
      expect(await lastOf(tx, A)).toBe(inbound);
      await tx`update public.messages set send_lane = null where id = ${slow}`;
      expect(await lastOf(tx, A)).toBe(slow);
      await tx`select public.thread_summary_refresh(${A})`;
      expect(await lastOf(tx, A)).toBe(slow);
    });
  });

  test('the lane and origin checks hold', async () => {
    await rolledBack(async (tx) => {
      const lane = tx.savepoint(
        (s) => s`insert into public.messages
        (direction, phone_e164, body, send_lane) values ('outbound', ${A}, 'x', 'fast')`,
      );
      await expect(lane).rejects.toThrow(/messages_send_lane_check/);
      const kind = tx.savepoint(
        (s) => s`insert into public.messages
        (direction, phone_e164, body, origin_kind) values ('outbound', ${A}, 'x', 'other')`,
      );
      await expect(kind).rejects.toThrow(/messages_origin_kind_check/);
      const pair = tx.savepoint(
        (s) => s`insert into public.messages
        (direction, phone_e164, body, origin_id) values ('outbound', ${A}, 'x', gen_random_uuid())`,
      );
      await expect(pair).rejects.toThrow(/messages_origin_pair_check/);
    });
  });

  test('the newest-row read still uses the phone index', async () => {
    await rolledBack(async (tx) => {
      await tx`insert into public.messages (direction, phone_e164, body, created_at, send_lane)
        select 'outbound', '+9665000712' || lpad(g::text, 2, '0'), 'e2e plan',
          now() - make_interval(mins => g), case when g % 3 = 0 then 'slow' end
        from generate_series(1, 90) g`;
      await tx`analyze public.messages`;
      await tx`set local enable_seqscan = off`;
      const query = `select m.id from public.messages m
        where m.phone_e164 = '${A}' and not public.message_is_reaction(m.interactive_payload)
          and m.send_lane is null
        order by m.created_at desc, m.id desc limit 1`;
      const plan = await planOf(tx, { label: 'newest not slow', query });
      expect(plan).toContain('messages_phone_idx');
    });
  });
});
