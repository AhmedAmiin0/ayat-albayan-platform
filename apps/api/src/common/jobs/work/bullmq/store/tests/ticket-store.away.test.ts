import { describe, expect, it, vi } from 'vitest';
import { BullmqTicketStore } from '@/common/jobs/work/bullmq/store';

/** Nothing listens on port 1. */
const NOWHERE = 'redis://127.0.0.1:1';

describe('BullmqTicketStore without its store', () => {
  it('refuses an offer at once, takes nothing and closes in time', async () => {
    const store = new BullmqTicketStore({ url: NOWHERE });
    const onTicket = vi.fn(() => Promise.resolve());
    const lane = store.open({ lane: 'paper', atOnce: 1, onTicket });
    const since = Date.now();
    await expect(lane.offer([{ id: 'w-1-0', data: { item: 1 }, rank: 1 }], 1)).rejects.toThrow(
      'the queue store is away',
    );
    await lane.close();
    await store.close();
    expect(Date.now() - since).toBeLessThan(1_000);
    expect(onTicket).not.toHaveBeenCalled();
  });

  it('connects to nothing before a lane opens, so closing it unused is nothing', async () => {
    await expect(new BullmqTicketStore({ url: NOWHERE }).close()).resolves.toBeUndefined();
  });
});
