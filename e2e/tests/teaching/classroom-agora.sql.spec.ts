import { expect, test } from '@playwright/test';
import { as, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { minutesIntoMonth } from './classroom-servers.helpers';

// Migration 20261229000710 (docs/82 §5) against the real database: how the month's Agora minutes
// are added up, «unheard», and that no client reaches the tables.

interface Usage {
  used_minutes: number;
  unheard: boolean;
}

const usage = async (tx: Tx): Promise<Usage | undefined> =>
  (await tx<Usage[]>`select used_minutes, unheard from public.agora_usage()`)[0];

const emptyAll = async (tx: Tx): Promise<void> => {
  await tx`delete from public.agora_stays`;
  await tx`delete from public.agora_seats`;
  await tx`delete from public.room_servers`;
};

/** A seat Agora told us joined `ago` before now (null: it never told us). */
const seat = (tx: Tx, uid: number, ago: string | null) =>
  tx`insert into public.agora_seats (uid, screen_uid, room, identity, name, role, joined_at)
    values (${uid}, ${uid + 1000}, 'r', ${`guest-${uid}`}, 'n', 'guest', now() - ${ago}::interval)`;

/** A leave of `uid`, `ago` before now, after `seconds` inside. */
const leave = (tx: Tx, uid: number, { ago, seconds }: { ago: string; seconds: number }) =>
  tx`insert into public.agora_stays (notice_id, room, uid, seconds, left_at)
    values (${`${uid}-${ago}`}, 'r', ${uid}, ${seconds}, now() - ${ago}::interval)`;

const rooms = async (tx: Tx, names: string[], ago: string): Promise<void> => {
  for (const name of names) {
    await tx`insert into public.room_servers (room, server, opened_on, pinned_at)
      values (${name}, 'agora', 'agora', now() - ${ago}::interval)`;
  }
};

const skipBefore = async (tx: Tx, minutes: number): Promise<void> =>
  test.skip((await minutesIntoMonth(tx)) < minutes, 'the stays would begin last month');

test.describe('classroom on Agora (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a leave counts its seconds, a part minute is whole, an open seat counts so far', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      expect(await usage(tx)).toEqual({ used_minutes: 0, unheard: false });
      await skipBefore(tx, 10);
      await leave(tx, 1, { ago: '10 seconds', seconds: 61 });
      expect(await usage(tx)).toMatchObject({ used_minutes: 2 });
      await seat(tx, 2, '3 minutes');
      await seat(tx, 3, null);
      expect(await usage(tx)).toMatchObject({ used_minutes: 5 });
    });
  });

  test('a seat that left is counted by its stay alone; one that came back counts again', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      await skipBefore(tx, 10);
      await seat(tx, 1, '6 minutes');
      await leave(tx, 1, { ago: '1 minute', seconds: 300 });
      expect(await usage(tx)).toMatchObject({ used_minutes: 5 });
      await tx`update public.agora_seats set joined_at = now() - interval '30 seconds'`;
      expect(await usage(tx)).toMatchObject({ used_minutes: 6 });
    });
  });

  test('a stay across the month start counts only its part in this month', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      await tx`insert into public.agora_stays (notice_id, room, uid, seconds, left_at)
        values ('across', 'r', 1, 3900, date_trunc('month', now() at time zone 'utc')
          at time zone 'utc' + interval '5 minutes')`;
      expect(await usage(tx)).toMatchObject({ used_minutes: 5 });
    });
  });

  test('a lost leave counts four hours, and a removal ends the seat', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      await skipBefore(tx, 5 * 60);
      await seat(tx, 1, '270 minutes');
      expect(await usage(tx)).toMatchObject({ used_minutes: 240 });
      await tx`update public.agora_seats set removed_at = joined_at + interval '20 minutes'`;
      expect(await usage(tx)).toMatchObject({ used_minutes: 20 });
    });
  });

  test('three rooms on Agora and no notification is unheard; a join alone clears it', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      await skipBefore(tx, 60);
      await rooms(tx, ['a', 'b'], '20 minutes');
      await rooms(tx, ['c'], '1 minute');
      expect(await usage(tx)).toMatchObject({ unheard: false });
      await rooms(tx, ['d'], '20 minutes');
      await tx`update public.room_servers set server = 'local' where room = 'a'`;
      expect(await usage(tx)).toMatchObject({ unheard: true });
      await seat(tx, 1, '19 minutes');
      expect(await usage(tx)).toMatchObject({ unheard: false });
    });
  });

  test('a signed-in admin reads neither table nor the function', async () => {
    const reads = [
      (tx: Tx) => tx`select uid from public.agora_seats`,
      (tx: Tx) => tx`select uid from public.agora_stays`,
      (tx: Tx) => tx`select unheard from public.agora_usage()`,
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
