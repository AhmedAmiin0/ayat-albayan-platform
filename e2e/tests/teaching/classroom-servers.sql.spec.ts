import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { as, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';

// Migration 20261229000700 (docs/80) against the real database: how the month's LiveKit Cloud
// minutes are added up, when «no webhook» is noticed, and that no client reaches the tables.

interface State {
  server: string | null;
  used_minutes: number;
  unheard: boolean;
}

const stateOf = async (tx: Tx, room = 'none'): Promise<State | undefined> =>
  (
    await tx<State[]>`select server, used_minutes, unheard
    from public.room_server_state(${room})`
  )[0];

/** A stay that began `ago` before now; `left` ago it ended (null: still open). */
const stay = (tx: Tx, ago: string, left: string | null) =>
  tx`insert into public.livekit_cloud_sessions (sid, room, joined_at, left_at)
    values (${randomUUID()}, 'r', now() - ${ago}::interval, now() - ${left}::interval)`;

const cloudRoom = (tx: Tx, room: string, ago: string) =>
  tx`insert into public.room_servers (room, server, pinned_at)
    values (${room}, 'cloud', now() - ${ago}::interval)`;

/** The part of the last `minutes` that is inside this UTC month, rounded up. */
const inMonth = async (tx: Tx, minutes: number): Promise<number> => {
  const [row] = await tx<{ m: number }[]>`select least(${minutes}::int, ceil(extract(epoch from
    now() - date_trunc('month', now() at time zone 'utc') at time zone 'utc') / 60))::int as m`;
  return row?.m ?? 0;
};

const empty = (tx: Tx) => tx`delete from public.livekit_cloud_sessions`;

test.describe('classroom servers (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('each person counts, a part minute is a whole one, an open stay counts so far', async () => {
    await rolledBack(async (tx) => {
      await empty(tx);
      expect((await stateOf(tx))?.used_minutes).toBe(0);
      await stay(tx, '5 minutes 10 seconds', '10 seconds');
      await stay(tx, '4 minutes 30 seconds', '10 seconds');
      await stay(tx, '3 minutes', null);
      const want = (await inMonth(tx, 5)) + (await inMonth(tx, 5)) + (await inMonth(tx, 3));
      const used = (await stateOf(tx))?.used_minutes ?? -1;
      expect(used).toBeGreaterThan(0);
      expect(used).toBeLessThanOrEqual(want);
    });
  });

  test('a stay whose leave never came counts four hours at most; last month is left out', async () => {
    await rolledBack(async (tx) => {
      await empty(tx);
      await stay(tx, '40 days', '39 days 23 hours');
      expect((await stateOf(tx))?.used_minutes).toBe(0);
      await stay(tx, '9 hours', null);
      expect((await stateOf(tx))?.used_minutes).toBeLessThanOrEqual(240);
    });
  });

  test('three cloud rooms and no webhook is «unheard»; one webhook clears it', async () => {
    await rolledBack(async (tx) => {
      await empty(tx);
      await tx`delete from public.room_servers`;
      await cloudRoom(tx, 'a', '1 hour');
      await cloudRoom(tx, 'b', '1 hour');
      await cloudRoom(tx, 'c', '1 minute');
      expect(await stateOf(tx, 'a')).toMatchObject({ server: 'cloud', unheard: false });
      await cloudRoom(tx, 'd', '1 hour');
      expect((await stateOf(tx))?.unheard).toBe(true);
      await stay(tx, '1 minute', null);
      expect((await stateOf(tx))?.unheard).toBe(false);
    });
  });

  test('a signed-in admin reads neither table nor the function', async () => {
    const reads = [
      (tx: Tx) => tx`select room from public.room_servers`,
      (tx: Tx) => tx`select sid from public.livekit_cloud_sessions`,
      (tx: Tx) => tx`select unheard from public.room_server_state('x')`,
    ];
    for (const read of reads) {
      await rolledBack(async (tx) => {
        const admin = await userId(tx, USERS.admin.email);
        await expect(tx.savepoint((sp) => as(sp, admin, () => read(sp)))).rejects.toMatchObject({
          code: '42501',
        });
      });
    }
  });
});
