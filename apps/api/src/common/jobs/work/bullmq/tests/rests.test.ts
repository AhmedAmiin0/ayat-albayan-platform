import { describe, expect, it } from 'vitest';
import { BullmqDelivery } from '@/common/jobs/work/bullmq';
import { probeTaker } from '@/common/jobs/work/testing/probe.work';
import { tableHarness } from '@/common/jobs/work/testing/table-harness';
import { FakeTicketStore } from '@/common/jobs/work/testing/tickets';

const REST_MS = 30_000;

/** Two processes over one table: the first one offers and is refused, the second one only takes. */
async function world(items: number) {
  const table = tableHarness();
  const tickets = new FakeTicketStore();
  const now = () => new Date(table.nowMs());
  const deps = { store: table.store, tickets, now, random: () => 0.5 };
  const refused = probeTaker(() => Promise.resolve({ state: 'later', code: 'busy' }));
  const well = probeTaker();
  const worker = new BullmqDelivery({ ...deps, fills: true });
  const helper = new BullmqDelivery({ ...deps, fills: false });
  for (let n = 1; n <= items; n += 1) await table.ask({ payload: { n } });
  worker.start([refused]);
  await worker.look('paper');
  await tickets.handOn();
  return { ...table, tickets, refused, well, worker, helper };
}

describe('BullmqDelivery: a process that was refused', () => {
  it('leaves the other tickets where they are, and takes them once its rest is over', async () => {
    const w = await world(2);
    expect(w.refused.take).toHaveBeenCalledTimes(1);
    expect(w.tickets.tickets).toHaveLength(1);
    await w.worker.look('paper');
    await w.tickets.handOn();
    expect(w.refused.take).toHaveBeenCalledTimes(1);
    w.passTime(REST_MS);
    await w.worker.look('paper');
    await w.tickets.handOn();
    await w.worker.stop(1_000);
    expect(w.refused.take).toHaveBeenCalledTimes(2);
  });

  it('still offers what is due, so a process that is well works it', async () => {
    const w = await world(1);
    w.helper.start([w.well]);
    await w.helper.look('paper');
    const id = await w.ask({ payload: { n: 2 } });
    await w.worker.look('paper');
    await w.tickets.handOn();
    await Promise.all([w.worker.stop(1_000), w.helper.stop(1_000)]);
    expect(w.row(id).state).toBe('done');
    expect(w.well.take).toHaveBeenCalledTimes(1);
    expect(w.refused.take).toHaveBeenCalledTimes(1);
  });

  it('takes nothing from the table either while the store is silent', async () => {
    const w = await world(2);
    w.tickets.silent = true;
    await w.worker.look('paper');
    await w.worker.stop(1_000);
    expect(w.refused.take).toHaveBeenCalledTimes(1);
  });

  it('lets go of what its turns shared, though more is due', async () => {
    const w = await world(2);
    await w.worker.look('paper');
    expect(w.refused.idle).toHaveBeenCalledTimes(1);
    await w.worker.stop(1_000);
  });
});
