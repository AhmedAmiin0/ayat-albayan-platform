import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import {
  ask,
  claim,
  endHold,
  failedEvents,
  finish,
  held,
  itemOf,
  PROBE,
} from '../../support/platform/work-items';
import type { Result } from '../../support/platform/work-items.types';

// How a claimed item ends or waits again (migration work_items: finish_work).

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const BUSY = { state: 'later', code: 'busy' };
const NOTHING = { id: '0', token: null };

async function ended(tx: Tx, result: Result) {
  const item = await held(tx);
  expect(await finish(tx, item, result)).toBe(true);
  return itemOf(tx, 'a:1');
}

test.describe('work items: finishing (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('done ends it, and a second end changes nothing', async () => {
    await rolledBack(async (tx) => {
      const item = await held(tx);
      expect(await finish(tx, item, { state: 'done' })).toBe(true);
      expect(await finish(tx, item, { state: 'failed', code: 'late' })).toBe(false);
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'done', code: null, token: null });
      expect(await failedEvents(tx, 'a')).toHaveLength(0);
    });
  });

  test('a token that is not the present one changes nothing', async () => {
    await rolledBack(async (tx) => {
      const item = await held(tx);
      expect(await finish(tx, { id: item.id, token: randomUUID() }, { state: 'done' })).toBe(false);
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'open', token: item.token });
    });
  });

  test('failed keeps its code and writes one event with ids only', async () => {
    await rolledBack(async (tx) => {
      const item = await ended(tx, { state: 'failed', code: 'print_failed' });
      expect(item).toMatchObject({ state: 'failed', code: 'print_failed', tries: 1 });
      expect((await failedEvents(tx, 'a')).map((e) => e.payload)).toEqual([
        { item_id: Number(item.id), kind: PROBE, subject: 'a' },
      ]);
    });
  });

  test('late: once another process holds it, the first one can end nothing', async () => {
    await rolledBack(async (tx) => {
      const first = await held(tx);
      await endHold(tx, first.id);
      const [second] = await claim(tx, { atOnce: 9 });
      expect(await finish(tx, first, { state: 'failed', code: 'threw' })).toBe(false);
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'open', token: second?.token });
    });
  });

  test('retry used a try; later and returned give it back', async () => {
    await rolledBack(async (tx) => {
      const retry = await ended(tx, { state: 'retry', code: 'threw', wait_ms: 60_000 });
      expect(retry).toMatchObject({ state: 'open', tries: 1, waits: 0, token: null });
      expect(retry.due_at.getTime()).toBeGreaterThan(retry.first_due_at.getTime() + 50_000);
      const later = await held(tx, 'b');
      await finish(tx, later, { ...BUSY, wait_ms: 30_000 });
      expect(await itemOf(tx, 'b:1')).toMatchObject({ tries: 0, waits: 1, code: 'busy' });
      const back = await held(tx, 'c');
      await finish(tx, back, { state: 'returned' });
      expect(await itemOf(tx, 'c:1')).toMatchObject({ tries: 0, waits: 0, token: null });
      expect((await claim(tx, { atOnce: 9 })).map((i) => i.key)).toEqual(['c:1']);
    });
  });

  test('its age counts from the first refusal, not from a long wait for a process', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1' });
      await tx`update public.work_items set first_due_at = now() - interval '3 days',
        due_at = now() - interval '3 days' where key = 'a:1'`;
      const { useful_until } = await itemOf(tx, 'a:1');
      const refuse = async () => {
        const [item] = await claim(tx);
        await finish(tx, item ?? NOTHING, { ...BUSY, wait_ms: 0 });
        return itemOf(tx, 'a:1');
      };
      const first = await refuse();
      expect(first).toMatchObject({ waits: 1, useful_until });
      expect(Math.abs(first.first_due_at.getTime() - Date.now())).toBeLessThan(HOUR_MS);
      expect(await refuse()).toMatchObject({ waits: 2, first_due_at: first.first_due_at });
    });
  });

  test('planned waits for its time, and its age starts there', async () => {
    await rolledBack(async (tx) => {
      const before = Date.now();
      const item = await ended(tx, { state: 'planned', wait_ms: DAY_MS });
      expect(item).toMatchObject({ state: 'open', tries: 0 });
      expect(Math.abs(item.due_at.getTime() - before - DAY_MS)).toBeLessThan(HOUR_MS);
      expect(item.first_due_at).toEqual(item.due_at);
      expect(item.useful_until.getTime()).toBe(item.due_at.getTime() + 14 * DAY_MS);
    });
  });

  test('planned forgets the tries and refusals before it: only those in a row count', async () => {
    await rolledBack(async (tx) => {
      await ended(tx, { state: 'retry', code: 'threw', wait_ms: 0 });
      const [refused] = await claim(tx);
      await finish(tx, refused ?? NOTHING, { ...BUSY, wait_ms: 0 });
      const [third] = await claim(tx);
      expect(third).toMatchObject({ tries: 2, waits: 1 });
      await finish(tx, third ?? NOTHING, { state: 'planned', wait_ms: 0 });
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'open', tries: 0, waits: 0 });
    });
  });

  test('failed, and asked for again later: the newer one closes it', async () => {
    await rolledBack(async (tx) => {
      await ended(tx, { state: 'failed', code: 'print_failed' });
      await ask(tx, { subject: 'a', key: 'a:2' });
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'stopped', code: 'replaced' });
    });
  });

  test('not done while a newer one waits: replaced, without an event', async () => {
    await rolledBack(async (tx) => {
      const old = await held(tx);
      await ask(tx, { subject: 'a', key: 'a:2' });
      expect(await finish(tx, old, { state: 'failed', code: 'print_failed' })).toBe(true);
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'stopped', code: 'replaced' });
      expect(await failedEvents(tx, 'a')).toHaveLength(0);
      expect((await claim(tx)).map((i) => i.key)).toEqual(['a:2']);
    });
  });
});
