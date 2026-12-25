import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import {
  ask,
  claim,
  committedLate,
  failedEvents,
  finish,
  held,
  itemOf,
  PROBE,
  SECOND,
} from '../../support/platform/work-items';
import type { Item } from '../../support/platform/work-items.types';

// Only a newer open item of its own kind and subject replaces one in hand that is not done
// (migration work_items: finish_work). Anything else beside it changes nothing, or the work and its
// bell would be lost.

const FAILED = { state: 'failed', code: 'print_failed' };
const RETRY = { state: 'retry', code: 'threw', wait_ms: 60_000 };

/** Each answers the item in hand. */
const BESIDE: Record<string, (tx: Tx) => Promise<Item>> = {
  'a newer item of another subject': async (tx) => {
    const item = await held(tx);
    await ask(tx, { subject: 'b', key: 'b:1' });
    return item;
  },
  'a newer item of another kind with the same subject': async (tx) => {
    const item = await held(tx);
    await ask(tx, { subject: 'a', key: 'a:2', kind: SECOND });
    return item;
  },
  'a newer item that has ended': async (tx) => {
    const item = await held(tx);
    await ask(tx, { subject: 'a', key: 'a:2' });
    await tx`update public.work_items set state = 'stopped', code = 'too_late', ended_at = now()
      where kind = ${PROBE} and key = 'a:2'`;
    return item;
  },
  'an older open item': async (tx) => {
    await ask(tx, { subject: 'a', key: 'a:0' });
    const item = await held(tx);
    await committedLate(tx, 'a:0');
    return item;
  },
};

test.describe('work items: what replaces the one in hand (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [beside, arrange] of Object.entries(BESIDE)) {
    test(`${beside}: a failure is a failure, with its event`, async () => {
      await rolledBack(async (tx) => {
        const item = await arrange(tx);
        expect(await finish(tx, item, FAILED)).toBe(true);
        expect(await itemOf(tx, item.key)).toMatchObject(FAILED);
        expect(await failedEvents(tx, 'a')).toHaveLength(1);
      });
    });

    test(`${beside}: a retry waits for its next try`, async () => {
      await rolledBack(async (tx) => {
        const item = await arrange(tx);
        expect(await finish(tx, item, RETRY)).toBe(true);
        expect(await itemOf(tx, item.key)).toMatchObject({ state: 'open', code: 'threw' });
      });
    });
  }

  for (const state of ['retry', 'later', 'planned', 'returned']) {
    test(`a newer one of its subject: after «${state}» it is over, and the newer one goes`, async () => {
      await rolledBack(async (tx) => {
        const item = await held(tx);
        await ask(tx, { subject: 'a', key: 'a:2' });
        expect(await finish(tx, item, { state, wait_ms: 60_000 })).toBe(true);
        const replaced = { state: 'stopped', code: 'replaced', token: null };
        expect(await itemOf(tx, 'a:1')).toMatchObject(replaced);
        expect((await claim(tx)).map((i) => i.key)).toEqual(['a:2']);
      });
    });
  }

  test('done is done, also when a newer one waits, and then the newer one goes', async () => {
    await rolledBack(async (tx) => {
      const item = await held(tx);
      await ask(tx, { subject: 'a', key: 'a:2' });
      expect(await finish(tx, item, { state: 'done' })).toBe(true);
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'done', code: null });
      expect((await claim(tx)).map((i) => i.key)).toEqual(['a:2']);
    });
  });
});
