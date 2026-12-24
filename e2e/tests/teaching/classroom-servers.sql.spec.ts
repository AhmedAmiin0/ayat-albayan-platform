import { expect, test } from '@playwright/test';
import { as, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { inMonth, onEmpty, stateOf, stay, token } from '../../support/teaching/classroom-servers';

// Migration 20261229000700 (docs/80) against the real database: how the month's LiveKit Cloud
// minutes are added up, each fact that decides a move, and that no client reaches the tables.

test.describe('classroom servers (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('each person counts, a part minute is a whole one, an open stay counts so far', async () => {
    await onEmpty(async (tx) => {
      expect((await stateOf(tx))?.used_minutes).toBe(0);
      await stay(tx, '5 minutes 10 seconds', '9 seconds');
      await stay(tx, '4 minutes 30 seconds', '10 seconds');
      await stay(tx, '3 minutes', null);
      const want =
        (await inMonth(tx, '5 minutes 10 seconds', '9 seconds')) +
        (await inMonth(tx, '4 minutes 30 seconds', '10 seconds')) +
        (await inMonth(tx, '3 minutes', '0'));
      expect((await stateOf(tx))?.used_minutes).toBe(want);
    });
  });

  test('a stay whose leave never came counts four hours; last month is left out', async () => {
    await onEmpty(async (tx) => {
      await stay(tx, '40 days', '39 days 23 hours');
      expect((await stateOf(tx))?.used_minutes).toBe(0);
      await stay(tx, '9 hours', null);
      expect((await stateOf(tx))?.used_minutes).toBe(await inMonth(tx, '9 hours', '5 hours'));
    });
  });

  test('a stay over the turn of the month counts only the part in this month', async () => {
    await onEmpty(async (tx) => {
      await tx`insert into public.livekit_cloud_sessions (sid, room, joined_at, left_at)
        select 'over', 'r', m.starts - interval '20 minutes', least(now(), m.starts + interval '7 minutes')
        from (select date_trunc('month', now() at time zone 'utc') at time zone 'utc' as starts) m`;
      const [row] = await tx<{ m: number }[]>`select least(7, ceil(extract(epoch from now()
        - date_trunc('month', now() at time zone 'utc') at time zone 'utc') / 60))::int as m`;
      expect((await stateOf(tx))?.used_minutes).toBe(row?.m);
    });
  });

  test('«unheard»: three rooms given tokens and nobody heard since, moved rooms too', async () => {
    await onEmpty(async (tx) => {
      await stay(tx, '3 hours', '2 hours');
      await token(tx, { room: 'a', ago: '1 hour' });
      await token(tx, { room: 'a', ago: '50 minutes', person: 'p2' });
      await token(tx, { room: 'b', ago: '1 hour' });
      await token(tx, { room: 'c', ago: '1 minute' });
      expect((await stateOf(tx))?.unheard).toBe(false);
      await token(tx, { room: 'd', ago: '1 hour' });
      await tx`insert into public.room_servers (room, server) values ('d', 'local')`;
      expect(await stateOf(tx, 'd')).toMatchObject({ server: 'local', unheard: true });
      await stay(tx, '1 minute', null);
      expect((await stateOf(tx))?.unheard).toBe(false);
    });
  });

  test('«unheard» forgets after a week, so LiveKit Cloud is tried again', async () => {
    await onEmpty(async (tx) => {
      for (const room of ['a', 'b', 'c']) await token(tx, { room, ago: '8 days' });
      expect((await stateOf(tx))?.unheard).toBe(false);
    });
  });

  test('who could not get in, and who may still be on the way', async () => {
    await onEmpty(async (tx) => {
      expect(await stateOf(tx, 'r')).toMatchObject({ tried: false, others_waiting: false });
      await token(tx, { room: 'r', ago: '1 minute' });
      expect(await stateOf(tx, 'r')).toMatchObject({ tried: true, others_waiting: false });
      expect(await stateOf(tx, 'r', 'p2')).toMatchObject({ tried: false, others_waiting: true });
      expect(await stateOf(tx, 'x')).toMatchObject({ tried: false, others_waiting: false });
      await token(tx, { room: 'r', ago: '30 seconds' });
      expect(await stateOf(tx, 'r', 'p2')).toMatchObject({ others_waiting: false });
      await stay(tx, '20 seconds', null);
      expect(await stateOf(tx, 'r')).toMatchObject({ tried: false, others_waiting: false });
    });
  });

  test('«just left» for two minutes, «quiet» after fifteen without a token or a leave', async () => {
    await onEmpty(async (tx) => {
      expect(await stateOf(tx, 'r')).toMatchObject({ just_left: false, quiet: true });
      await stay(tx, '1 hour', '1 minute');
      expect(await stateOf(tx, 'r')).toMatchObject({ just_left: true, quiet: false });
      await tx`update public.livekit_cloud_sessions set left_at = now() - interval '3 minutes'`;
      expect(await stateOf(tx, 'r')).toMatchObject({ just_left: false, quiet: false });
      await tx`update public.livekit_cloud_sessions set left_at = now() - interval '16 minutes'`;
      expect((await stateOf(tx, 'r'))?.quiet).toBe(true);
      await token(tx, { room: 'r', ago: '14 minutes', person: 'p2' });
      expect((await stateOf(tx, 'r'))?.quiet).toBe(false);
    });
  });

  test('a signed-in admin reads none of the tables nor the function', async () => {
    const reads = [
      (tx: Tx) => tx`select room from public.room_servers`,
      (tx: Tx) => tx`select sid from public.livekit_cloud_sessions`,
      (tx: Tx) => tx`select person from public.livekit_cloud_tokens`,
      (tx: Tx) => tx`select unheard from public.room_server_state('x', 'p1')`,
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
