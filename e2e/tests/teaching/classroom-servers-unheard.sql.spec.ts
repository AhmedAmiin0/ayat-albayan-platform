import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { cloudRoom, emptyAll, minutesIntoMonth, stateOf, stay } from './classroom-servers.helpers';

// Migration 20261229000700 (docs/80 §3): «unheard», rooms opened on LiveKit Cloud and no webhook
// since, so the month's hours are not being counted and automatic uses our own server.

const unheard = async (tx: Tx): Promise<boolean | undefined> => (await stateOf(tx))?.unheard;

const threeSilent = async (tx: Tx, ago: string): Promise<void> => {
  for (const room of ['a', 'b', 'c']) await cloudRoom(tx, room, ago);
};

/** The rooms 20 minutes old must be inside this month for these cases. */
const skipEarlyInMonth = async (tx: Tx): Promise<void> =>
  test.skip((await minutesIntoMonth(tx)) < 60, 'first hour of the month: rooms began last month');

test.describe('classroom servers: no webhook (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a room pinned in the same second as the last join is not silent', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      await skipEarlyInMonth(tx);
      await stay(tx, '20 minutes 1 second', '5 minutes');
      await threeSilent(tx, '20 minutes');
      expect(await unheard(tx)).toBe(false);
    });
  });

  test('three cloud rooms and no webhook; a room opened ten minutes ago or less waits', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      await skipEarlyInMonth(tx);
      await cloudRoom(tx, 'a', '20 minutes');
      await cloudRoom(tx, 'b', '20 minutes');
      await cloudRoom(tx, 'c', '1 minute');
      expect(await stateOf(tx, 'a')).toMatchObject({ server: 'cloud', unheard: false });
      await cloudRoom(tx, 'd', '20 minutes');
      expect(await unheard(tx)).toBe(true);
    });
  });

  test('moving one of the three rooms to our server keeps it unheard', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      await skipEarlyInMonth(tx);
      await threeSilent(tx, '20 minutes');
      await tx`update public.room_servers set server = 'local' where room = 'a'`;
      expect(await stateOf(tx, 'a')).toMatchObject({ server: 'local', unheard: true });
    });
  });

  test('an old stay, then three silent rooms, is unheard; a new webhook clears it', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      await skipEarlyInMonth(tx);
      await stay(tx, '40 minutes', '35 minutes');
      await threeSilent(tx, '20 minutes');
      expect(await unheard(tx)).toBe(true);
      await stay(tx, '1 minute', null);
      expect(await unheard(tx)).toBe(false);
    });
  });

  test('three silent rooms eight days old are not unheard any more', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      const minutes = await minutesIntoMonth(tx);
      test.skip(minutes < 8 * 24 * 60 + 60, 'before the 9th the month bound alone would pass it');
      await threeSilent(tx, '8 days');
      expect(await unheard(tx)).toBe(false);
    });
  });

  test('silent rooms of last month are not counted after the 1st', async () => {
    await rolledBack(async (tx) => {
      await emptyAll(tx);
      const minutes = await minutesIntoMonth(tx);
      test.skip(minutes >= 6 * 24 * 60, 'from the 7th the week bound already covers it');
      await threeSilent(tx, `${minutes + 30} minutes`);
      expect(await unheard(tx)).toBe(false);
    });
  });
});
