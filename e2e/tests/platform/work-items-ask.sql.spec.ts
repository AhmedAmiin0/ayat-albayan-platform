import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { ask, finish, held, itemOf, PROBE, SECOND } from '../../support/platform/work-items';

// What asking for work writes, and what it leaves alone (migration work_items: enqueue_work and
// enqueue_work_items).

const DAY_MS = 86_400_000;
const inDays = (n: number) => new Date(Date.now() + n * DAY_MS);

test.describe('work items: asking (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('an item for later is of use for 14 days from its own time', async () => {
    await rolledBack(async (tx) => {
      const dueAt = inDays(3);
      await ask(tx, { subject: 'a', key: 'a:1', dueAt: dueAt.toISOString() });
      const item = await itemOf(tx, 'a:1');
      expect(item).toMatchObject({ due_at: dueAt, first_due_at: dueAt });
      expect(item.useful_until.getTime()).toBe(dueAt.getTime() + 14 * DAY_MS);
    });
  });

  test('however it goes on waiting, it is of use no longer than before', async () => {
    await rolledBack(async (tx) => {
      for (const state of ['retry', 'later', 'returned']) {
        const item = await held(tx, state);
        await finish(tx, item, { state, wait_ms: 60_000 });
        const { useful_until } = item;
        expect(await itemOf(tx, item.key)).toMatchObject({ state: 'open', useful_until });
      }
    });
  });

  test('it replaces nothing of another kind with the same subject', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1', kind: SECOND });
      await ask(tx, { subject: 'a', key: 'a:1' });
      expect(await itemOf(tx, 'a:1', SECOND)).toMatchObject({ state: 'open', code: null });
    });
  });

  test('an older item that is done stays done', async () => {
    await rolledBack(async (tx) => {
      await finish(tx, await held(tx), { state: 'done' });
      await ask(tx, { subject: 'a', key: 'a:2' });
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'done', code: null });
    });
  });

  test('no payload is an empty one', async () => {
    await rolledBack(async (tx) => {
      await tx`select public.enqueue_work(${PROBE}, 'a', 'a:1', null)`;
      expect((await itemOf(tx, 'a:1')).payload).toEqual({});
    });
  });

  test('many at once: each keeps its own time, and one without is due now', async () => {
    await rolledBack(async (tx) => {
      const dueAt = inDays(3);
      const item = (key: string) => ({ kind: PROBE, subject: key, key, payload: {} });
      const asked = tx.json([{ ...item('later'), due_at: dueAt.toISOString() }, item('now')]);
      await tx`select public.enqueue_work_items(${asked})`;
      expect((await itemOf(tx, 'later')).due_at).toEqual(dueAt);
      expect((await itemOf(tx, 'now')).due_at.getTime()).toBeLessThan(Date.now() + DAY_MS);
    });
  });
});
