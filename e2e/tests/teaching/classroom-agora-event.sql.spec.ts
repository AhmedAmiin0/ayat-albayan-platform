import { expect, test } from '@playwright/test';
import { as, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { cloudRoom, emptyAll, minutesIntoMonth, stateOf } from './classroom-servers.helpers';

// Migration 20261229000710 (docs/82 §5) against the real database: the order of one person's joins
// and leaves (agora_event), and a room that came from Agora in the «unheard» of LiveKit Cloud.

const T = '2026-10-05T16:05:00.000Z';
const NEXT = '2026-10-05T16:05:00.001Z';
const BEFORE = '2026-10-05T16:04:59.999Z';

interface Told {
  happened_at: Date;
  fresh: boolean;
}

const event = async (tx: Tx, seq: number, at = T): Promise<[string, boolean] | null> => {
  const [told] = await tx<Told[]>`select happened_at, fresh
    from public.agora_event(1, ${seq}, ${at}::timestamptz)`;
  return told ? [told.happened_at.toISOString(), told.fresh] : null;
};

const seat = (tx: Tx) =>
  tx`insert into public.agora_seats (uid, screen_uid, room, identity, name, role)
    values (1, 1001, 'r', 'guest-1', 'n', 'guest')`;

/** A room that opened on Agora an hour ago and went to LiveKit Cloud `ago` before now. */
const cameFromAgora = (tx: Tx, room: string, ago: string) =>
  tx`insert into public.room_servers (room, server, opened_on, pinned_at, cloud_since)
    values (${room}, 'cloud', 'agora', now() - interval '1 hour', now() - ${ago}::interval)`;

test.describe('classroom on Agora: order and moves (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a leave and a join in the same second keep their order', async () => {
    await rolledBack(async (tx) => {
      await tx`delete from public.agora_seats`;
      await seat(tx);
      expect(await event(tx, 5)).toEqual([T, true]);
      expect(await event(tx, 6)).toEqual([NEXT, true]);
    });
  });

  test('also when the older one comes last, and an event sent again keeps its time', async () => {
    await rolledBack(async (tx) => {
      await tx`delete from public.agora_seats`;
      await seat(tx);
      expect(await event(tx, 6)).toEqual([T, true]);
      expect(await event(tx, 5)).toEqual([BEFORE, false]);
      expect(await event(tx, 6)).toEqual([T, true]);
      expect(await event(tx, 7)).toEqual([NEXT, true]);
      expect(await event(tx, 7)).toEqual([NEXT, true]);
    });
  });

  test('a later second is kept, and a number that is no seat has no order', async () => {
    await rolledBack(async (tx) => {
      await tx`delete from public.agora_seats`;
      expect(await event(tx, 5)).toBeNull();
      await seat(tx);
      await event(tx, 5);
      expect(await event(tx, 6, '2026-10-05T16:06:00.000Z')).toEqual([
        '2026-10-05T16:06:00.000Z',
        true,
      ]);
    });
  });

  test('three rooms that came to LiveKit Cloud from Agora, and no webhook, are unheard', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      test.skip((await minutesIntoMonth(tx)) < 60, 'the rooms would begin last month');
      await cameFromAgora(tx, 'a', '20 minutes');
      await cameFromAgora(tx, 'b', '20 minutes');
      await cameFromAgora(tx, 'c', '1 minute');
      expect(await stateOf(tx, 'a')).toMatchObject({ server: 'cloud', unheard: false });
      await cloudRoom(tx, 'd', '20 minutes');
      expect(await stateOf(tx)).toMatchObject({ unheard: true });
    });
  });

  test('a signed-in admin cannot run agora_event', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      await expect(tx.savepoint((sp) => as(sp, admin, () => event(sp, 1)))).rejects.toMatchObject({
        code: '42501',
      });
    });
  });
});
