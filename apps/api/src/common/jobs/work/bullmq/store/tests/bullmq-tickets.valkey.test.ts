import { randomUUID } from 'node:crypto';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { onTestFinished, describe, expect, it, vi } from 'vitest';
import { ticketStoreAt } from '@/common/jobs/work/bullmq/store';
import { storeUrl } from '@/common/jobs/work/testing/tickets';
import { gate } from '@/common/jobs/work/testing/probe.work';

const url = storeUrl();
const ticket = (item: number) => ({ id: `w-${String(item)}-0`, data: { item }, rank: 1 });

/** One process on a queue of its own, and a second pair of eyes on it. */
async function world(onTicket: () => Promise<void>, { atOnce = 1, begun = true } = {}) {
  const prefix = `test:${randomUUID()}`;
  const connection = new Redis(url, { maxRetriesPerRequest: null });
  const queue = new Queue('paper', { connection, prefix });
  const store = await ticketStoreAt({ url, prefix });
  const lane = store.open({ lane: 'paper', atOnce, onTicket });
  onTestFinished(async () => {
    await lane.close();
    await queue.obliterate({ force: true });
    await queue.close();
    connection.disconnect();
  });
  await vi.waitFor(async () => expect(await queue.getWorkersCount()).toBe(1));
  // Its other connection, which offers, may still be opening.
  await vi.waitFor(() => lane.offer([], atOnce));
  if (begun) lane.hold(false);
  const waiting = () => queue.getJobCountByTypes('wait', 'prioritized');
  return { lane, waiting, inHand: () => queue.getActiveCount() };
}

describe('BullmqTicketLane on a real store', () => {
  it('just made it leaves a ticket that waits already, until its first round lets it go', async () => {
    const onTicket = vi.fn(() => Promise.resolve());
    const { lane, waiting } = await world(onTicket, { begun: false });
    await lane.offer([ticket(1)], 1);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect([onTicket.mock.calls.length, await waiting()]).toEqual([0, 1]);
    lane.hold(false);
    await vi.waitFor(() => expect(onTicket).toHaveBeenCalledTimes(1));
  });

  it.each([true, false])(
    'closed before its first round it takes nothing, on hold: %s',
    async (held) => {
      const onTicket = vi.fn(() => Promise.resolve());
      const { lane, waiting } = await world(onTicket, { begun: false });
      await lane.offer([ticket(1)], 1);
      if (held) lane.hold(true);
      const since = Date.now();
      await lane.close();
      lane.hold(false);
      expect(Date.now() - since).toBeLessThan(1_000);
      expect([onTicket.mock.calls.length, await waiting()]).toEqual([0, 1]);
    },
  );

  it.each([false, true])(
    'closing waits for the ticket in hand and tells the store it is over, on hold: %s',
    async (held) => {
      const { opened, open } = gate();
      const onTicket = vi.fn(() => opened);
      const { lane, inHand } = await world(onTicket);
      await lane.offer([ticket(1)], 1);
      await vi.waitFor(() => expect(onTicket).toHaveBeenCalled());
      lane.hold(held);
      expect(await inHand()).toBe(1);
      const closing = lane.close();
      open();
      await closing;
      expect(await inHand()).toBe(0);
    },
  );

  it('while it closes, one of two in hand ends: the next ticket stays for others', async () => {
    const [first, second] = [gate(), gate()];
    const onTicket = vi.fn(() => second.opened).mockImplementationOnce(() => first.opened);
    const { lane, waiting, inHand } = await world(onTicket, { atOnce: 2 });
    await lane.offer([ticket(1), ticket(2)], 2);
    await vi.waitFor(() => expect(onTicket).toHaveBeenCalledTimes(2));
    await lane.offer([ticket(3), ticket(4)], 2);
    const closing = lane.close();
    first.open();
    await vi.waitFor(async () => expect(await inHand()).toBe(1));
    second.open();
    await closing;
    expect([await waiting(), await inHand()]).toEqual([2, 0]);
  });

  it('on hold it leaves a ticket where it is, and takes it when it may go on', async () => {
    const onTicket = vi.fn(() => Promise.resolve());
    const { lane, waiting } = await world(onTicket);
    await lane.offer([ticket(1)], 1);
    await vi.waitFor(() => expect(onTicket).toHaveBeenCalledTimes(1));
    onTicket.mockImplementationOnce(() => (lane.hold(true), Promise.resolve()));
    await lane.offer([ticket(2), ticket(3)], 1);
    await vi.waitFor(() => expect(onTicket).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(await waiting()).toBe(1);
    lane.hold(false);
    await vi.waitFor(() => expect(onTicket).toHaveBeenCalledTimes(3));
  });

  it('a ticket whose turn broke is gone: the row says when it is tried again', async () => {
    const onTicket = vi.fn(() => Promise.reject(new Error('db away')));
    const { lane, waiting, inHand } = await world(onTicket);
    await lane.offer([ticket(1)], 1);
    await vi.waitFor(async () => {
      expect(onTicket).toHaveBeenCalledTimes(1);
      expect((await waiting()) + (await inHand())).toBe(0);
    });
  });
});
