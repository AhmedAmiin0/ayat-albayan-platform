import { describe, expect, it, vi } from 'vitest';
import { BullmqDelivery } from '@/common/jobs/work/bullmq';
import { DONE, probeTaker } from '@/common/jobs/work/testing/probe.work';
import { tableHarness } from '@/common/jobs/work/testing/table-harness';
import { FakeTicketStore } from '@/common/jobs/work/testing/ticket-store.fake';

function world() {
  const table = tableHarness();
  const tickets = new FakeTicketStore();
  const now = () => new Date(table.nowMs());
  const deps = { store: table.store, tickets, fills: true, now, random: () => 0.5 };
  const process = (over: { fills?: boolean } = {}) => new BullmqDelivery({ ...deps, ...over });
  return { ...table, tickets, process };
}

describe('BullmqDelivery: rows become tickets, tickets become turns', () => {
  it('offers what is due and takes nothing by itself; the ticket is worked by its row', async () => {
    const w = world();
    const taker = probeTaker();
    const id = await w.ask({});
    const process = w.process();
    process.start([taker]);
    await process.look('paper');
    expect(w.tickets.tickets).toEqual([{ id: `w-${String(id)}-0`, data: { item: id }, rank: 1 }]);
    expect(taker.take).not.toHaveBeenCalled();
    await w.tickets.handOn();
    await process.stop(1_000);
    expect(taker.take).toHaveBeenCalledTimes(1);
    expect(w.row(id).state).toBe('done');
  });

  it('writes the limit of the lane into the store in every round: the store may forget it', async () => {
    const w = world();
    await w.ask({});
    const process = w.process();
    process.start([probeTaker()]);
    await process.look('paper');
    await process.look('paper');
    await process.stop(1_000);
    expect(w.tickets.limits).toEqual([1, 1]);
    expect(w.tickets.tickets).toHaveLength(1);
  });

  it('a silent store: the round takes from the table, and the next one tries the store', async () => {
    const w = world();
    const taker = probeTaker();
    const first = await w.ask({ payload: { n: 1 } });
    const process = w.process();
    process.start([taker]);
    w.tickets.silent = true;
    await process.look('paper');
    expect(w.row(first).state).toBe('done');
    w.tickets.silent = false;
    await w.ask({ payload: { n: 2 } });
    await process.look('paper');
    expect(taker.take).toHaveBeenCalledTimes(1);
    expect(w.tickets.tickets).toHaveLength(1);
    await process.stop(1_000);
  });

  it('a silent store does not slow the lane down: everything due is worked in one look', async () => {
    const w = world();
    const taker = probeTaker();
    for (const n of [1, 2, 3, 4]) await w.ask({ payload: { n } });
    w.tickets.silent = true;
    const process = w.process();
    process.start([taker]);
    await process.look('paper');
    await process.stop(1_000);
    expect(taker.take).toHaveBeenCalledTimes(4);
    expect(taker.idle).toHaveBeenCalledTimes(1);
  });

  it('a ticket whose item is done, held or gone does nothing', async () => {
    const w = world();
    const taker = probeTaker();
    await w.ask({});
    const process = w.process();
    process.start([taker]);
    await process.look('paper');
    await w.dieWithOne();
    await w.tickets.handOn();
    await w.tickets.lanes.at(-1)?.onTicket({ item: 999 });
    await process.stop(1_000);
    expect(taker.take).not.toHaveBeenCalled();
  });

  it('a refusal rests the lane: nothing is offered and no ticket is taken until it is over', async () => {
    const w = world();
    const taker = probeTaker(() => Promise.resolve({ state: 'later', code: 'busy' }));
    for (const n of [1, 2]) await w.ask({ payload: { n } });
    const process = w.process();
    process.start([taker]);
    await process.look('paper');
    await w.tickets.handOn();
    expect(taker.take).toHaveBeenCalledTimes(1);
    await process.look('paper');
    expect(w.tickets.tickets).toHaveLength(0);
    w.passTime(30_000);
    await process.look('paper');
    await process.stop(1_000);
    expect(w.tickets.tickets).toHaveLength(2);
  });

  it('a database that is away is no silent store: nothing is thrown, the next look works', async () => {
    const w = world();
    await w.ask({});
    vi.spyOn(w.store, 'due').mockRejectedValueOnce(new Error('db away'));
    const process = w.process();
    process.start([probeTaker()]);
    await expect(process.look('paper')).resolves.toBeUndefined();
    expect(w.store.claims).toBe(0);
    await process.look('paper');
    await process.stop(1_000);
    expect(w.tickets.tickets).toHaveLength(1);
  });

  it('a process that only takes offers nothing, and works what others offered', async () => {
    const w = world();
    const taker = probeTaker(() => Promise.resolve(DONE));
    const id = await w.ask({});
    const worker = w.process();
    const helper = w.process({ fills: false });
    worker.start([probeTaker()]);
    helper.start([taker]);
    await helper.look('paper');
    expect(w.tickets.tickets).toHaveLength(0);
    await worker.look('paper');
    await w.tickets.handOn();
    await Promise.all([worker.stop(1_000), helper.stop(1_000)]);
    expect(taker.take).toHaveBeenCalledTimes(1);
    expect(w.row(id).state).toBe('done');
  });

  it('what cannot end before the stop is given back, no try used', async () => {
    const w = world();
    const taker = probeTaker(() => new Promise(() => undefined));
    const id = await w.ask({});
    const process = w.process();
    process.start([taker]);
    await process.look('paper');
    const working = w.tickets.handOn();
    await vi.waitFor(() => expect(taker.take).toHaveBeenCalled());
    await expect(process.stop(50)).resolves.toBe('stopped');
    await working;
    expect(w.row(id)).toMatchObject({ state: 'open', tries: 0, token: null, code: null });
  });
});
