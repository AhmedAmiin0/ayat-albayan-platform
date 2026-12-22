import { afterEach, describe, expect, it } from 'vitest';
import { setNumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import { fakeDb } from '@/common/db/testing/fake-db';
import { WindowRepo } from '@/modules/messaging/whatsapp/sender/window/window.repo';

const filters = (calls: { method: string; args: unknown[] }[]) =>
  calls.map((c) => [c.method, ...c.args]);
const update = (calls: { method: string; args: unknown[] }[]) =>
  filters(calls).find((c) => c[0] === 'update')?.[1];

afterEach(() => setNumbersOverlay(null));

describe('WindowRepo.release: one compare-and-set, never a row released twice', () => {
  it('answered on chat: the hold cleared, its stamp kept (as before)', async () => {
    const { db, calls } = fakeDb({ messages: [{ data: [{ id: 'h1' }] }] });
    await expect(new WindowRepo(db).release(['h1'])).resolves.toBe(1);
    expect(update(calls)).toEqual({
      error_code: null,
      error_text: null,
      next_attempt_at: null,
      scheduled_for: null,
    });
    expect(filters(calls)).toContainEqual(['eq', 'status', 'queued']);
    expect(filters(calls)).toContainEqual(['eq', 'error_code', 'awaiting_reply']);
  });

  it('answered on notifications: restamped to that line (legacy: no number)', async () => {
    const { db, calls } = fakeDb({ messages: [{ data: [{ id: 'h1' }] }] });
    await new WindowRepo(db).release(['h1'], 'notifications');
    expect(update(calls)).toMatchObject({
      error_code: null,
      line: 'notifications',
      number_id: null,
    });
    expect(filters(calls)).toContainEqual(['eq', 'error_code', 'awaiting_reply']);
  });

  it('module mode: restamped to the notifications default number', async () => {
    setNumbersOverlay({ values: {}, numberIds: { notifications: 'n-2' }, numbers: [] });
    const { db, calls } = fakeDb({ messages: [{ data: [{ id: 'h1' }] }] });
    await new WindowRepo(db).release(['h1'], 'notifications');
    expect(update(calls)).toMatchObject({ line: 'notifications', number_id: 'n-2' });
  });

  it('another pass released it first: nothing matched, 0', async () => {
    const { db } = fakeDb({ messages: [{ data: [] }] });
    await expect(new WindowRepo(db).release(['h1'], 'notifications')).resolves.toBe(0);
  });
});
