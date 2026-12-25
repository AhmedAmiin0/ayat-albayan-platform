import { describe, expect, it } from 'vitest';
import { BullmqDelivery } from '@/common/jobs/work/bullmq';
import { probeTaker } from '@/common/jobs/work/testing/probe.work';
import { tableHarness } from '@/common/jobs/work/testing/table-harness';
import { FakeTicketStore } from '@/common/jobs/work/testing/ticket-store.fake';

/** One process with nothing in hand, over a table with so many items due. */
async function world(items: number) {
  const table = tableHarness();
  const tickets = new FakeTicketStore();
  const taker = probeTaker();
  const delivery = new BullmqDelivery({ store: table.store, tickets, fills: true });
  for (let n = 1; n <= items; n += 1) await table.ask({ payload: { n } });
  return { ...table, tickets, taker, delivery };
}

describe('BullmqDelivery: a ticket whose own item cannot be taken', () => {
  it('the lane is full elsewhere: a round costs one ticket, and the rest stay', async () => {
    const w = await world(5);
    await w.dieWithOne();
    w.delivery.start([w.taker]);
    for (const round of [1, 2]) {
      await w.delivery.look('paper');
      await w.tickets.handOn();
      expect(w.tickets.tickets, `round ${String(round)}`).toHaveLength(3);
    }
    expect(w.taker.take).not.toHaveBeenCalled();
    await w.delivery.stop(1_000);
  });

  it('its item is over: it is worth another one that is due, so old tickets hold nothing up', async () => {
    const w = await world(2);
    w.delivery.start([w.taker]);
    for (const item of [998, 999]) await w.tickets.lanes.at(-1)?.onTicket({ item });
    await w.delivery.stop(1_000);
    expect(w.taker.take).toHaveBeenCalledTimes(2);
  });
});
