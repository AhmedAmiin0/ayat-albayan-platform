import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { finish, held, itemOf } from '../../support/platform/work-items';

// What an item keeps while it goes on waiting (migration work_items: finish_work). Its age and its
// refusals decide when it is given up, so a retry or a deploy must not start them again.

const HOUR_MS = 3_600_000;

test.describe('work items: what a wait keeps (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [state, waits] of [
    ['retry', 2],
    ['returned', 2],
    ['later', 3],
  ] as const) {
    test(`after «${state}» its age and its end of use stay, and ${waits} refusals count`, async () => {
      await rolledBack(async (tx) => {
        const item = await held(tx);
        const first_due_at = new Date(Date.now() - 3 * HOUR_MS);
        await tx`update public.work_items set waits = 2, first_due_at = ${first_due_at}
          where id = ${item.id}`;
        expect(await finish(tx, item, { state, wait_ms: 60_000 })).toBe(true);
        const kept = { first_due_at, useful_until: item.useful_until, waits };
        expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'open', ...kept });
      });
    });
  }
});
