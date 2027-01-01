import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { CAIRO, child, clock, RIYADH } from '../../../support/finance/month-edges';
import { one, subscription } from '../../../support/sales/assistant';

// subscription_already_started: whether the course began before its package was written down. The
// day of writing is Riyadh's, whatever clock the family lives by.

const FIRST_DAY = '2026-02-01';

const started = async (tx: Tx, sub: string) =>
  one(
    await tx<{ answer: boolean | null }[]>`select
      public.subscription_already_started(${sub}) as answer`,
  ).answer;

async function writtenAt(tx: Tx, student: string, at: string): Promise<string> {
  const sub = await subscription(tx, student, { price: 200, startsOn: FIRST_DAY });
  await tx`update public.subscriptions set created_at = ${at} where id = ${sub}`;
  return sub;
}

test.describe('a course that began before its package was written down', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const tz of [RIYADH, CAIRO]) {
    test(`the day of writing ends at midnight in Riyadh, for a child in ${tz} too`, async () => {
      await rolledBack(async (tx) => {
        const student = await child(tx);
        await tx`update public.students set tz = ${tz} where id = ${student}`;
        const answer = async (local: string) =>
          started(tx, await writtenAt(tx, student, await clock(tx, local, RIYADH)));
        expect(await answer('2026-01-31 23:59:59.999')).toBe(false);
        expect(await answer('2026-02-01 00:00')).toBe(false);
        expect(await answer('2026-02-01 23:59:59.999')).toBe(false);
        expect(await answer('2026-02-02 00:00')).toBe(true);
        expect(await answer('2026-02-02 02:59:59.999')).toBe(true);
      });
    });
  }

  test('lessons used before count as begun; a package that is not there has no answer', async () => {
    await rolledBack(async (tx) => {
      const used = await subscription(tx, await child(tx), { price: 200, usedBefore: 1 });
      expect(await started(tx, used)).toBe(true);
      expect(await started(tx, randomUUID())).toBeNull();
    });
  });
});
