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

  test('many at once: each keeps its subject, payload and time, and one without a time is due now', async () => {
    await rolledBack(async (tx) => {
      const dueAt = inDays(3);
      const item = (key: string) => ({ kind: PROBE, subject: 'a', key, payload: { of: key } });
      const asked = tx.json([{ ...item('later'), due_at: dueAt.toISOString() }, item('now')]);
      await tx`select public.enqueue_work_items(${asked})`;
      const later = { subject: 'a', payload: { of: 'later' }, due_at: dueAt };
      expect(await itemOf(tx, 'later')).toMatchObject(later);
      const now = await itemOf(tx, 'now');
      expect(now).toMatchObject({ subject: 'a', payload: { of: 'now' } });
      expect(now.due_at.getTime()).toBeLessThan(Date.now() + DAY_MS);
    });
  });
});
