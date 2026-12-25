import { describe, expect, it, vi } from 'vitest';
import { BullmqDelivery } from '@/common/jobs/work/bullmq';
import { gate, probeTaker } from '@/common/jobs/work/testing/probe.work';
import { tableHarness } from '@/common/jobs/work/testing/table-harness';
import { FakeTicketStore } from '@/common/jobs/work/testing/ticket-store.fake';

/** One process that runs, and one item that is due. */
async function world() {
  const table = tableHarness();
  const tickets = new FakeTicketStore();
  const taker = probeTaker();
  const delivery = new BullmqDelivery({ store: table.store, tickets, fills: true });
  const id = await table.ask({});
  delivery.start([taker]);
  return { ...table, tickets, taker, delivery, id };
}

describe('BullmqDelivery: a process that stops begins nothing new', () => {
  it('its round only now hears what is due: the item stays for the next process', async () => {
    const w = await world();
    const { opened, open } = gate();
    const due = w.store.due.bind(w.store);
    vi.spyOn(w.store, 'due').mockImplementationOnce((q) => opened.then(() => due(q)));
    const looking = w.delivery.look('paper');
    const stopping = w.delivery.stop(1_000);
    open();
    await Promise.all([looking, stopping]);
    expect(w.taker.take).not.toHaveBeenCalled();
    expect(w.row(w.id)).toMatchObject({ state: 'open', tries: 0 });
  });

  it('the ticket in hand turns out to be spent: it is worth no other item any more', async () => {
    const w = await world();
    const lane = w.tickets.lanes.at(-1);
    const ending = w.delivery.stop(1_000);
    await lane?.onTicket({ item: 999 });
    await ending;
    expect(w.taker.take).not.toHaveBeenCalled();
    expect(w.row(w.id)).toMatchObject({ state: 'open', tries: 0 });
  });
});
