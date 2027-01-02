import { describe, expect, it, vi } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { FinishedPackagesRepo } from '@/modules/finance/stripe/renewals/preview';
import { endedOn, packageId } from '@/modules/finance/stripe/renewals/preview/preview.fakes';

type Call = [table: string, step: string, ...args: unknown[]];

/** A read per table, answered with its rows; every filter is recorded. */
function readable(tables: Record<string, unknown[]>, error: object | null = null) {
  const calls: Call[] = [];
  const from = vi.fn((table: string) => {
    const answer = Promise.resolve({ data: error ? null : tables[table], error });
    const step =
      (name: string) =>
      (...args: unknown[]) => {
        calls.push([table, name, ...args]);
        return chain;
      };
    const names = ['select', 'lte', 'gte', 'gt', 'in', 'not', 'order', 'limit'];
    const chain: object = Object.assign(answer, Object.fromEntries(names.map((n) => [n, step(n)])));
    return chain;
  });
  return { repo: new FinishedPackagesRepo({ from } as unknown as Db), calls, from };
}
const ended = (day: number) => ({ subscription_id: packageId(day), ended_at: endedOn(day) });
const since = '2026-12-03T00:00:00.000Z';

describe('FinishedPackagesRepo.lately', () => {
  it('packages with nothing left that ended since then, the newest first', async () => {
    const t = readable({
      v_subscription_balance: [ended(28), ended(20)],
      subscriptions: [{ id: packageId(20) }, { id: packageId(28) }],
    });
    expect(await t.repo.lately({ since, most: 50 })).toEqual({
      packages: [ended(28), ended(20)],
      total: 2,
    });
    const view = t.calls.filter(([table]) => table === 'v_subscription_balance');
    expect(view.slice(0, 4)).toEqual([
      ['v_subscription_balance', 'select', 'subscription_id, ended_at'],
      ['v_subscription_balance', 'lte', 'remaining', 0],
      ['v_subscription_balance', 'gte', 'ended_at', since],
      ['v_subscription_balance', 'order', 'ended_at', { ascending: false }],
    ]);
  });

  it('a free, a trial or a cancelled package is left out, as the job leaves it out', async () => {
    const t = readable({
      v_subscription_balance: [ended(28), ended(20)],
      subscriptions: [{ id: packageId(20) }],
    });
    expect(await t.repo.lately({ since, most: 50 })).toEqual({ packages: [ended(20)], total: 1 });
    expect(t.calls).toContainEqual(['subscriptions', 'gt', 'price', 0]);
    expect(t.calls).toContainEqual(['subscriptions', 'not', 'status', 'in', '(cancelled,trial)']);
    expect(t.calls).toContainEqual(['subscriptions', 'in', 'id', [packageId(28), packageId(20)]]);
  });

  it('at most as many as asked, and how many there were without the ones left out', async () => {
    const days = [28, 27, 26, 25];
    const t = readable({
      v_subscription_balance: days.map(ended),
      subscriptions: [26, 25, 27].map((day) => ({ id: packageId(day) })),
    });
    expect(await t.repo.lately({ since, most: 2 })).toEqual({
      packages: [ended(27), ended(26)],
      total: 3,
    });
  });

  it('nothing finished: the packages are not read', async () => {
    const t = readable({ v_subscription_balance: [] });
    expect(await t.repo.lately({ since, most: 50 })).toEqual({ packages: [], total: 0 });
    expect(t.from).toHaveBeenCalledTimes(1);
  });

  it('a failed read is an error, never an empty list', async () => {
    const t = readable({}, { code: '57014', message: 'statement timeout' });
    await expect(t.repo.lately({ since, most: 50 })).rejects.toThrow();
  });
});
