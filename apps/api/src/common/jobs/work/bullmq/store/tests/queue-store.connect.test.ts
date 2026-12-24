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

  it('says once that the store is away and once that it is back, without its address', () => {
    const { offers, log } = connected();
    offers.emit('error', new Error('connect ECONNREFUSED'));
    offers.emit('error', new Error('connect ECONNREFUSED'));
    expect(log.warn).toHaveBeenCalledTimes(1);
    offers.emit('ready');
    offers.emit('ready');
    expect(log.log).toHaveBeenCalledTimes(1);
    offers.emit('error', new Error('connect ECONNREFUSED'));
    expect(log.warn).toHaveBeenCalledTimes(2);
    expect(JSON.stringify([log.warn.mock.calls, log.log.mock.calls])).not.toMatch(/secret|127/);
  });
});
