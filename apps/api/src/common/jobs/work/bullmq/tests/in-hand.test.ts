import { Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BullmqDelivery } from '@/common/jobs/work/bullmq';
import { DONE, gate, probeTaker } from '@/common/jobs/work/testing/probe.work';
import { tableHarness } from '@/common/jobs/work/testing/table-harness';
import { FakeTicketStore } from '@/common/jobs/work/testing/ticket-store.fake';
import type { ProbeTaker } from '@/common/jobs/work/testing/probe.work.types';

/** One process, and one item whose ticket it has just been given. */
async function world(take?: ProbeTaker['take']) {
  const table = tableHarness();
  const tickets = new FakeTicketStore();
  const taker = probeTaker(take);
  const delivery = new BullmqDelivery({ store: table.store, tickets, fills: true });
  const id = await table.ask({});
  delivery.start([taker]);
  await delivery.look('paper');
  return { ...table, taker, delivery, id, working: tickets.handOn() };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('BullmqDelivery: an item in hand', () => {
  it('a round that finds nothing else due leaves alone what the turn still uses', async () => {
    const { opened, open } = gate();
    const w = await world(() => opened.then(() => DONE));
    await vi.waitFor(() => expect(w.taker.take).toHaveBeenCalled());
    await w.delivery.look('paper');
    expect(w.taker.idle).not.toHaveBeenCalled();
    open();
    await w.working;
    await w.delivery.look('paper');
    expect(w.taker.idle).toHaveBeenCalledTimes(1);
    await w.delivery.stop(1_000);
  });

  it('that became somebody else’s: its end is not kept, and the log says so', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const { opened, open } = gate();
    const w = await world(() => opened.then(() => DONE));
    await vi.waitFor(() => expect(w.taker.take).toHaveBeenCalled());
    w.row(w.id).token = 'another turn';
    open();
    await w.working;
    expect(w.row(w.id)).toMatchObject({ state: 'open', token: 'another turn' });
    const told = `probe.first item ${String(w.id)}: its hold was over, done not kept`;
    expect(warn.mock.calls).toEqual([[told]]);
    await w.delivery.stop(1_000);
  });

  it('once it stopped, nothing of it keeps the process alive', async () => {
    vi.useFakeTimers();
    const w = await world();
    await w.working;
    await w.delivery.stop(60_000);
    expect(vi.getTimerCount()).toBe(0);
  });
});
