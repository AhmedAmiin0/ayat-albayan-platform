import { describe, expect, it, vi } from 'vitest';
import type { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';
import type { MoneyWrites } from '@/modules/finance/subscriptions/money/money-writes';
import {
  STUDENT_ID,
  SUB_ID,
  subRow,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import type { SubscriptionsRepo } from '@/modules/finance/subscriptions/shared/subscriptions.repo';
import {
  StartBack,
  startsBackRow,
} from '@/modules/finance/subscriptions/start-date-edit/start-back';

const ACTOR = 'ad000000-0000-4000-8000-0000000000ad';
/** Recorded Mon 2026-12-14 21:30 UTC = Tue 15 Dec in Riyadh; starts Sat 2026-12-26. */
const ROW = subRow({ starts_on: '2026-12-26', created_at: '2026-12-14T21:30:00Z' });

function setup(used = 0, row = ROW) {
  const rows = { get: vi.fn().mockResolvedValue(row) };
  const balance = {
    forSubscriptions: vi.fn(async () => new Map([[SUB_ID, { lessons_used: used }]])),
  };
  const writes = { done: vi.fn(), recorded: vi.fn() };
  const start = new StartBack(
    rows as unknown as SubscriptionsRepo,
    balance as unknown as BalanceRepo,
    writes as unknown as MoneyWrites,
  );
  return { rows, balance, writes, start };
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

  it('a first lesson on or after the start: nothing to move, nothing read', async () => {
    const { start, rows } = setup();
    expect(await start.back(SUB, '2026-12-26')).toEqual({});
    expect(await start.back(SUB, '2026-12-27')).toEqual({});
    expect(rows.get).not.toHaveBeenCalled();
  });

  it('before it: from the start to the first lesson’s day while it may move, else 400', async () => {
    const back = { startsBack: { from: '2026-12-26', to: '2026-12-20' } };
    expect(await setup().start.back(SUB, '2026-12-20')).toEqual(back);
    const refused = setup(1).start.back(SUB, '2026-12-20');
    await expect(refused).rejects.toMatchObject({ response: { code: 'starts_before_subscription' } });
  });
});

describe('the move itself is the booking RPC’s (migration 20261219000700)', () => {
  it('startsBackRow: the starts_back key create_booking and change_course read', () => {
    const back = { from: '2026-12-26', to: '2026-12-20' };
    const row = startsBackRow({ subscriptionId: SUB_ID, back, tz: 'Africa/Cairo' });
    expect(row).toEqual({ subscription_id: SUB_ID, ...back, tz: 'Africa/Cairo' });
  });

  it('recorded: after the commit only the follow-ups run; the RPC wrote the audit row', async () => {
    const { start, writes } = setup();
    await start.recorded({ subscriptionId: SUB_ID, studentId: STUDENT_ID, actorId: ACTOR });
    const entry = { actorId: ACTOR, entity: 'subscriptions', entityId: SUB_ID, action: 'update' };
    expect(writes.recorded).toHaveBeenCalledWith(entry, STUDENT_ID);
    expect(writes.done).not.toHaveBeenCalled();
  });
});
