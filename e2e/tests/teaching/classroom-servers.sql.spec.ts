import { expect, test } from '@playwright/test';
import { as, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { emptyAll, minutesIntoMonth, stateOf, stay } from './classroom-servers.helpers';

// Migration 20261229000700 (docs/80 §3) against the real database: how the month's LiveKit Cloud
// minutes are added up, and that no client reaches the tables. «unheard»:
// classroom-servers-unheard.sql.spec.ts.

const used = async (tx: Tx): Promise<number> => (await stateOf(tx))?.used_minutes ?? -1;

test.describe('classroom servers: minutes (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('each person counts, a part minute is a whole one, an open stay counts so far', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      expect(await used(tx)).toBe(0);
      test.skip((await minutesIntoMonth(tx)) < 6, 'the stays would begin last month');
      await stay(tx, '5 minutes 10 seconds', '10 seconds');
      expect(await used(tx)).toBe(5);
      await stay(tx, '4 minutes 30 seconds', '10 seconds');
      expect(await used(tx)).toBe(10);
      await stay(tx, '3 minutes', null);
      expect(await used(tx)).toBe(13);
    });
  });

  test('a stay across the month start counts only its part in this month', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      await tx`insert into public.livekit_cloud_sessions (sid, room, joined_at, left_at)
        select 'across', 'r', m.starts - interval '1 hour', m.starts + interval '5 minutes'
        from (select date_trunc('month', now() at time zone 'utc') at time zone 'utc' as starts) m`;
      expect(await used(tx)).toBe(5);
    });
  });

  test('a stay whose leave never came counts four hours; last month is left out', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      await stay(tx, '40 days', '39 days 23 hours');
      expect(await used(tx)).toBe(0);
      test.skip((await minutesIntoMonth(tx)) < 5 * 60, 'the stay would begin last month');
      await stay(tx, '5 hours', null);
      expect(await used(tx)).toBe(240);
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
