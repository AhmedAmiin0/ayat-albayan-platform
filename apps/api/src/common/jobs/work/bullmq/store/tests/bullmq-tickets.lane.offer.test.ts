import * as library from 'bullmq';
import { Logger } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BullmqTicketLane } from '@/common/jobs/work/bullmq/store/bullmq-tickets.lane';
import {
  freshLibrary,
  links,
  never,
  queue,
} from '@/common/jobs/work/bullmq/store/testing/library.fake';

vi.mock(
  'bullmq',
  async () => (await import('@/common/jobs/work/bullmq/store/testing/library.fake')).bullmq,
);
vi.mock(
  '@/common/jobs/work/bullmq/store/queue-store.connect',
  async () => (await import('@/common/jobs/work/bullmq/store/testing/library.fake')).connect,
);

const warn = vi.spyOn(Logger.prototype, 'warn');
const ticket = (item: number) => ({ id: `w-${String(item)}-0`, data: { item }, rank: 2 });
const opened = () =>
  new BullmqTicketLane(
    { lane: 'paper', atOnce: 3, onTicket: () => Promise.resolve() },
    { url: 'redis://x' },
    library,
  );

beforeEach(() => {
  freshLibrary();
  warn.mockReset().mockReturnValue(undefined);
});

describe('BullmqTicketLane: offering', () => {
  it('writes the limit of the lane, then each ticket under its own id, and keeps none once read', async () => {
    await opened().offer([ticket(7)], 1);
    expect(queue.setGlobalConcurrency).toHaveBeenCalledWith(1);
    const opts = { jobId: 'w-7-0', priority: 2, removeOnComplete: true, removeOnFail: true };
    expect(queue.addBulk).toHaveBeenCalledWith([{ name: 'paper', data: { item: 7 }, opts }]);
    expect(queue.setGlobalConcurrency).toHaveBeenCalledBefore(queue.addBulk);
  });

  it('a store that is away is not asked at all', async () => {
    const lane = opened();
    links.offers.status = 'reconnecting';
    await expect(lane.offer([ticket(1)], 1)).rejects.toThrow('the queue store is away');
    expect(queue.setGlobalConcurrency).not.toHaveBeenCalled();
  });

  it('a store that does not answer is not waited for beyond its limit', async () => {
    const lane = opened();
    queue.addBulk.mockImplementation(never);
    await expect(lane.offer([ticket(1)], 1)).rejects.toThrow('the queue store does not answer');
  });

  it('a refusal that lasts is one line, and one more after an offer that went well', async () => {
    const lane = opened();
    const refused = async () => {
      queue.addBulk.mockRejectedValueOnce(new Error('OOM'));
      await expect(lane.offer([ticket(1)], 1)).rejects.toThrow('OOM');
    };
    await refused();
    await refused();
    expect(warn.mock.calls).toEqual([
      ['no ticket offered, work goes on from the table: Error: OOM'],
    ]);
    await lane.offer([ticket(1)], 1);
    await refused();
    expect(warn).toHaveBeenCalledTimes(2);
  });
});
