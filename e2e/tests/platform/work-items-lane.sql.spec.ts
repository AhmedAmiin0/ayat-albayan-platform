import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import {
  ask,
  claim,
  endHold,
  HOLD_MS,
  offered,
  PROBE,
  SECOND,
} from '../../support/platform/work-items';

// How many a lane takes and for how long it holds them (migration work_items: claim_work), and how
// many due_work offers.

const HOUR_MS = 3_600_000;

test.describe('work items: the room of a lane (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a process that died takes no room: the lane goes on once its hold is over', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1' });
      const [dead] = await claim(tx);
      await endHold(tx, dead?.id ?? '');
      expect((await claim(tx)).map((i) => i.key)).toEqual(['a:1']);
    });
  });

  test('what is in hand of a kind the lane does not have takes no room either', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'b', key: 'b:1', kind: SECOND });
      expect(await claim(tx, { kinds: [SECOND] })).toHaveLength(1);
      await ask(tx, { subject: 'a', key: 'a:1' });
      expect((await claim(tx)).map((i) => i.key)).toEqual(['a:1']);
    });
  });

  test('nor does an item that waits for its own time', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1', dueAt: '2099-01-01T00:00:00Z' });
      await ask(tx, { subject: 'b', key: 'b:1' });
      expect((await claim(tx)).map((i) => i.key)).toEqual(['b:1']);
    });
  });

  test('a limit that was lowered below what is in hand leaves no room', async () => {
    await rolledBack(async (tx) => {
      for (const key of ['1', '2', '3']) await ask(tx, { subject: key, key });
      expect(await claim(tx, { atOnce: 2, take: 2 })).toHaveLength(2);
      expect(await claim(tx, { atOnce: 1 })).toHaveLength(0);
    });
  });

  test('no more than asked for, however much room there is', async () => {
    await rolledBack(async (tx) => {
      for (const key of ['1', '2', '3']) await ask(tx, { subject: key, key });
      expect(await claim(tx, { atOnce: 9, take: 1 })).toHaveLength(1);
      expect(await claim(tx, { atOnce: 9, take: 2 })).toHaveLength(2);
    });
  });

  test('a hold counts from the claim, also for an item that was due long ago', async () => {
    await rolledBack(async (tx) => {
      const dueAt = new Date(Date.now() - HOUR_MS).toISOString();
      await ask(tx, { subject: 'a', key: 'a:1', dueAt });
      const [item] = await claim(tx, { atOnce: 9 });
      expect(Math.abs(Number(item?.due_at) - Date.now() - HOLD_MS)).toBeLessThan(HOLD_MS / 2);
      expect(await claim(tx, { atOnce: 9 })).toHaveLength(0);
    });
  });

  test('due_work offers as many as asked for, one at least and a thousand at most', async () => {
    await rolledBack(async (tx) => {
      await tx`insert into public.work_items (kind, subject, key)
        select ${PROBE}::text, n::text, n::text from generate_series(1, 1001) n`;
      expect(await offered(tx, [PROBE], 2)).toHaveLength(2);
      expect(await offered(tx, [PROBE], 0)).toHaveLength(1);
      expect(await offered(tx, [PROBE], 5_000)).toHaveLength(1_000);
    });
  });
});
