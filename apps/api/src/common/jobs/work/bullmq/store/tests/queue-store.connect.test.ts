import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectQueueStore } from '@/common/jobs/work/bullmq/store/queue-store.connect';

/** Nothing listens on port 1. */
const NOWHERE = 'redis://:secret@127.0.0.1:1';

const opened: { disconnect: () => void }[] = [];

function connected() {
  const log = { log: vi.fn(), warn: vi.fn() };
  const { offers, takes } = connectQueueStore(NOWHERE, log);
  opened.push(offers, takes);
  return { offers, takes, log };
}

afterEach(() => {
  for (const connection of opened.splice(0)) connection.disconnect();
});

describe('connectQueueStore', () => {
  it('an offer fails at once while the store is away, a take waits for it', () => {
    const { offers, takes } = connected();
    expect(offers.options).toMatchObject({ enableOfflineQueue: false, commandTimeout: 2_000 });
    expect(takes.options.maxRetriesPerRequest).toBeNull();
    return expect(offers.ping()).rejects.toThrow();
  });

  it('both keep trying for as long as the process lives, at most every ten seconds', () => {
    const { offers, takes } = connected();
    for (const { options } of [offers, takes]) {
      expect([1, 3, 10, 5_000].map((n) => options.retryStrategy?.(n))).toEqual([
        1_000, 3_000, 10_000, 10_000,
      ]);
      expect(options.connectTimeout).toBe(1_000);
    }
  });

  it('says once that the store is away and once that it is back, without its address', () => {
    const { offers, log } = connected();
    offers.emit('error', new Error('connect ECONNREFUSED'));
    offers.emit('error', new Error('connect ECONNREFUSED'));
    expect(log.warn.mock.calls).toEqual([['the queue store is away: work goes on from the table']]);
    offers.emit('ready');
    offers.emit('ready');
    expect(log.log.mock.calls).toEqual([['the queue store is back']]);
    offers.emit('error', new Error('connect ECONNREFUSED'));
    expect(log.warn).toHaveBeenCalledTimes(2);
    expect(JSON.stringify([log.warn.mock.calls, log.log.mock.calls])).not.toMatch(/secret|127/);
  });
});
