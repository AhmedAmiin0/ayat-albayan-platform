import { describe, expect, it, vi } from 'vitest';
import type { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';
import type { MoneyWrites } from '@/modules/finance/subscriptions/money/money-writes';
import {
  STUDENT_ID,
  SUB_ID,
  subRow,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import type {
  SubRow,
  SubscriptionsRepo,
} from '@/modules/finance/subscriptions/shared/subscriptions.repo';
import { StartBack } from '@/modules/finance/subscriptions/start-date-edit/start-back';
import type { StartDateEditRepo } from '@/modules/finance/subscriptions/start-date-edit/start-date-edit.repo';

const ACTOR = 'ad000000-0000-4000-8000-0000000000ad';
/** Recorded Mon 2026-12-14 21:30 UTC = Tue 15 Dec in Riyadh; starts Sat 2026-12-26. */
const ROW = subRow({ starts_on: '2026-12-26', created_at: '2026-12-14T21:30:00Z' });

function setup(used = 0, row = ROW) {
  const rows = { get: vi.fn().mockResolvedValue(row) };
  const balance = {
    forSubscriptions: vi.fn(async () => new Map([[SUB_ID, { lessons_used: used }]])),
  };
  const moved = async (w: { to: string }): Promise<SubRow | null> => ({ ...row, starts_on: w.to });
  const repo = { setStartsOn: vi.fn(moved) };
  const writes = { done: vi.fn() };
  const start = new StartBack(
    rows as unknown as SubscriptionsRepo,
    balance as unknown as BalanceRepo,
    repo as unknown as StartDateEditRepo,
    writes as unknown as MoneyWrites,
  );
  return { rows, balance, repo, writes, start };
}

describe('StartBack.fixed: may a first lesson move the start back (docs/75 call 1)?', () => {
  it('nothing counted, a day on or after the one it was recorded (Riyadh): it moves', async () => {
    const { start, balance } = setup();
    expect(await start.fixed(SUB_ID, '2026-12-15')).toBe(false);
    expect(balance.forSubscriptions).toHaveBeenCalledWith([SUB_ID]);
  });

  it('one lesson counted (or used before the platform): the start stays', async () => {
    expect(await setup(1).start.fixed(SUB_ID, '2026-12-20')).toBe(true);
  });

  it('before the Riyadh day it was recorded: the start stays (commission)', async () => {
    expect(await setup().start.fixed(SUB_ID, '2026-12-14')).toBe(true);
  });

  it('no balance row yet counts as nothing used; a missing package is fixed', async () => {
    const empty = setup();
    empty.balance.forSubscriptions.mockResolvedValue(new Map());
    expect(await empty.start.fixed(SUB_ID, '2026-12-20')).toBe(false);
    const gone = setup();
    gone.rows.get.mockResolvedValue(null);
    expect(await gone.start.fixed(SUB_ID, '2026-12-20')).toBe(true);
  });
});

describe('StartBack.back: the day a booking moves the start back to', () => {
  const SUB = { id: SUB_ID, starts_on: '2026-12-26' };

  it('on or after the start: nothing to move, nothing read', async () => {
    const { start, rows } = setup();
    expect(await start.back(SUB, '2026-12-26')).toEqual({});
    expect(await start.back(SUB, '2026-12-27')).toEqual({});
    expect(rows.get).not.toHaveBeenCalled();
  });

  it('before it: the first lesson’s day while it may move, else 400', async () => {
    expect(await setup().start.back(SUB, '2026-12-20')).toEqual({ startsBack: '2026-12-20' });
    const refused = setup(1).start.back(SUB, '2026-12-20');
    await expect(refused).rejects.toMatchObject({ response: { code: 'starts_before_subscription' } });
  });
});

describe('StartBack.move: the write before the booking', () => {
  it('moves starts_on back by compare-and-set, audited, the balance recomputed', async () => {
    const { start, repo, writes } = setup();
    await start.move({ id: SUB_ID, to: '2026-12-20', actorId: ACTOR });
    expect(repo.setStartsOn).toHaveBeenCalledWith({ id: SUB_ID, from: '2026-12-26', to: '2026-12-20' });
    const after = { ...ROW, starts_on: '2026-12-20' };
    expect(writes.done).toHaveBeenCalledWith(
      { actorId: ACTOR, entity: 'subscriptions', entityId: SUB_ID, action: 'update', before: ROW, after },
      STUDENT_ID,
    );
  });

  it('a start already on or before the day (a retry) writes nothing', async () => {
    for (const to of ['2026-12-26', '2026-12-30']) {
      const { start, repo, writes } = setup();
      await start.move({ id: SUB_ID, to, actorId: ACTOR });
      expect([repo.setStartsOn.mock.calls.length, writes.done.mock.calls.length]).toEqual([0, 0]);
    }
  });

  it('a lesson counted meanwhile: 400 starts_before_subscription, nothing written', async () => {
    const { start, repo } = setup(1);
    const move = start.move({ id: SUB_ID, to: '2026-12-20', actorId: ACTOR });
    await expect(move).rejects.toMatchObject({ response: { code: 'starts_before_subscription' } });
    expect(repo.setStartsOn).not.toHaveBeenCalled();
  });

  it('another write changed the day first: 409 start_date_changed, nothing audited', async () => {
    const { start, repo, writes } = setup();
    repo.setStartsOn.mockResolvedValue(null);
    const move = start.move({ id: SUB_ID, to: '2026-12-20', actorId: ACTOR });
    await expect(move).rejects.toMatchObject({ response: { code: 'start_date_changed' } });
    expect(writes.done).not.toHaveBeenCalled();
  });
});
