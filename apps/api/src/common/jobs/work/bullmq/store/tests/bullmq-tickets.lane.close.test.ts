import * as library from 'bullmq';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BullmqTicketLane } from '@/common/jobs/work/bullmq/store/bullmq-tickets.lane';
import {
  freshLibrary,
  handOver,
  links,
  never,
  queue,
  worker,
} from '@/common/jobs/work/bullmq/store/testing/library.fake';
import { gate } from '@/common/jobs/work/testing/probe.work';

vi.mock(
  'bullmq',
  async () => (await import('@/common/jobs/work/bullmq/store/testing/library.fake')).bullmq,
);
vi.mock(
  '@/common/jobs/work/bullmq/store/queue-store.connect',
  async () => (await import('@/common/jobs/work/bullmq/store/testing/library.fake')).connect,
);

const opened = (onTicket: () => Promise<void> = () => Promise.resolve()) =>
  new BullmqTicketLane({ lane: 'paper', atOnce: 3, onTicket }, { url: 'redis://x' }, library);

beforeEach(freshLibrary);

describe('BullmqTicketLane: closing', () => {
  it('takes nothing more, waits for the ticket in hand, tells the store and lets go of it', async () => {
    const hand = gate();
    const lane = opened(() => hand.opened);
    const turn = handOver({ item: 1 });
    const closing = lane.close();
    expect(worker.pause).toHaveBeenCalledWith(true);
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(worker.close).not.toHaveBeenCalled();
    hand.open();
    await Promise.all([turn, closing]);
    expect(worker.close).toHaveBeenCalledWith(false);
    expect(worker.close).toHaveBeenCalledBefore(links.takes.disconnect);
    expect(queue.close).toHaveBeenCalledBefore(links.offers.disconnect);
  });

  it('lets go of the store only once it has heard', async () => {
    const heard = gate();
    const lane = opened();
    worker.close.mockImplementation(() => heard.opened);
    const closing = lane.close();
    await new Promise((resolve) => setImmediate(resolve));
    expect(worker.close).toHaveBeenCalled();
    expect(links.takes.disconnect).not.toHaveBeenCalled();
    heard.open();
    await closing;
    expect(links.takes.disconnect).toHaveBeenCalledTimes(1);
  });

  it('a ticket that comes while it closes is not begun, and nothing takes its hold back', async () => {
    const onTicket = vi.fn(() => Promise.resolve());
    const lane = opened(onTicket);
    const closing = lane.close();
    await handOver({ item: 2 });
    lane.hold(false);
    await closing;
    expect(onTicket).not.toHaveBeenCalled();
    expect(worker.resume).not.toHaveBeenCalled();
  });

  it('a turn that broke is for the store to hear, and holds no close back', async () => {
    const lane = opened(() => Promise.reject(new Error('db away')));
    await expect(handOver({ item: 1 })).rejects.toThrow('db away');
    await lane.close();
    expect(worker.close).toHaveBeenCalledWith(false);
  });

  it('a store that is away is left at once', async () => {
    const lane = opened();
    links.takes.status = 'reconnecting';
    worker.close.mockImplementation(never);
    const late = new Promise((resolve) => setTimeout(resolve, 10, 'late'));
    await expect(Promise.race([lane.close(), late])).resolves.toBeUndefined();
    expect(worker.close).toHaveBeenCalledWith(true);
    expect(links.takes.disconnect).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['says nothing', never],
    ['refuses', () => Promise.reject(new Error('READONLY'))],
  ])('a store that %s while it closes is let go of all the same', async (_, answer) => {
    const lane = opened();
    worker.close.mockImplementation(answer);
    queue.close.mockRejectedValue(new Error('READONLY'));
    await lane.close();
    expect(links.takes.disconnect).toHaveBeenCalledTimes(1);
    expect(links.offers.disconnect).toHaveBeenCalledTimes(1);
  });
});
