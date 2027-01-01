import { afterEach, expect, it, vi } from 'vitest';
import { jobBeats } from '@/common/jobs/beats';
import { BullmqDelivery } from '@/common/jobs/work/bullmq';
import { PROBE_KIND, probeTaker } from '@/common/jobs/work/testing/probe.work';
import { tableHarness } from '@/common/jobs/work/testing/table-harness';
import { FakeTicketStore } from '@/common/jobs/work/testing/tickets';
import type { WorkStore } from '@/common/jobs/work/work.types';

// The worker offers what is due and the second process is quicker: it gets every ticket. Only the
// worker's heartbeat reaches the admins, so its rounds have to notice what goes wrong over there.

async function twoProcesses(items: number) {
  const table = tableHarness();
  const claims = vi.fn<WorkStore['claim']>((c) => table.store.claim(c));
  const store: WorkStore = {
    add: (requests) => table.store.add(requests),
    due: (q) => table.store.due(q),
    claim: claims,
    finish: (item, finish) => table.store.finish(item, finish),
  };
  const tickets = new FakeTicketStore();
  const [own, other] = [probeTaker(), probeTaker()];
  /** How far the clock of this machine is from the one of the database. */
  const skew = { ms: 0 };
  const deps = { tickets, now: () => new Date(table.nowMs() + skew.ms) };
  const worker = new BullmqDelivery({ ...deps, store, fills: true });
  const second = new BullmqDelivery({ ...deps, store: table.store, fills: false });
  worker.start([own]);
  second.start([other]);
  await second.look('paper');
  for (let n = 1; n <= items; n += 1) await table.ask({ payload: { n } });
  const good = vi.spyOn(jobBeats, 'ok');
  /** Whether the worker's round was a good one. */
  const offerOnly = async (afterMs: number): Promise<boolean> => {
    const before = good.mock.calls.length;
    table.passTime(afterMs);
    await worker.look('paper');
    return good.mock.calls.length > before;
  };
  /** The second process gets at once what the round offers. */
  const round = async (): Promise<boolean> => {
    const well = await offerOnly(5_000);
    await tickets.handOn().catch(() => undefined);
    return well;
  };
  const stop = () => Promise.all([worker.stop(1_000), second.stop(1_000)]);
  return { table, skew, claims, own, other, round, offerOnly, stop };
}

afterEach(() => vi.restoreAllMocks());

it('every claim refused: the worker is not well either, and well again after it', async () => {
  const t = await twoProcesses(3);
  const claim = vi.spyOn(t.table.store, 'claim').mockRejectedValue(new Error('refused'));
  const rounds = [await t.round(), await t.round(), await t.round(), await t.round()];
  expect(rounds).toEqual([true, true, false, false]);
  claim.mockRestore();
  expect([await t.round(), await t.round()]).toEqual([true, true]);
  await t.stop();
  expect(t.table.store.rows.map((r) => r.state)).toEqual(['done', 'done', 'done']);
});

it('the second process works what is offered: the worker takes nothing from the table', async () => {
  const t = await twoProcesses(0);
  for (const n of [1, 2, 3, 4]) {
    await t.table.ask({ payload: { n } });
    expect(await t.round()).toBe(true);
  }
  await t.stop();
  expect(t.claims).not.toHaveBeenCalled();
  expect(t.other.take).toHaveBeenCalledTimes(4);
});

it('an offer that others leave: a while it is theirs, then a round asks the table as well', async () => {
  const t = await twoProcesses(2);
  const claim = { lane: 'paper', kinds: [PROBE_KIND], atOnce: 1, take: 1, holdMs: 60_000 } as const;
  await t.table.store.claim(claim);
  for (const afterMs of [0, 100, 0, 5_000]) expect(await t.offerOnly(afterMs)).toBe(true);
  expect(t.claims).not.toHaveBeenCalled();
  expect(await t.offerOnly(5_000)).toBe(true);
  expect(t.claims).toHaveBeenCalledTimes(1);
  expect(t.own.take).not.toHaveBeenCalled();
  await t.stop();
});

it('the clock is set back while an offer stands: the next round asks, not one an hour later', async () => {
  const t = await twoProcesses(1);
  await t.offerOnly(0);
  t.skew.ms = -3_600_000;
  await t.offerOnly(5_000);
  await t.stop();
  expect(t.own.take).toHaveBeenCalledTimes(1);
});
