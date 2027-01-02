import { EventEmitter } from 'node:events';
import { vi } from 'vitest';

// Test helper (not a test): stands in for BullMQ and its two connections, so the lane's own rules
// run without a store. What the library does with a real one stands in the *.valkey.test.ts files.

/** As short as a test may wait. */
const LIMIT_MS = 40;

export const links = {
  offers: { status: 'ready', disconnect: vi.fn() },
  takes: { status: 'ready', disconnect: vi.fn() },
};
export const queue = {
  setGlobalConcurrency: vi.fn(),
  addBulk: vi.fn(),
  close: vi.fn(),
  on: vi.fn(),
};
export const worker = { run: vi.fn(), pause: vi.fn(), resume: vi.fn(), close: vi.fn() };
/** What the lane made them with. */
export const made = {
  queue: vi.fn(),
  worker:
    vi.fn<
      (lane: string, work: (job: { data: unknown }) => Promise<void>, options: object) => void
    >(),
};
/** What the library tells the lane. */
export const events = new EventEmitter();

export const bullmq = {
  Queue: function Queue(...given: unknown[]) {
    made.queue(...given);
    return queue;
  },
  Worker: function Worker(...given: Parameters<typeof made.worker>) {
    made.worker(...given);
    return { ...worker, on: events.on.bind(events) };
  },
};
export const connect = { connectQueueStore: () => links, STORE_LIMIT_MS: LIMIT_MS };

/** The library hands a ticket to the lane that was opened last. */
export const handOver = (data: unknown): Promise<void> | undefined =>
  made.worker.mock.lastCall?.[1]({ data });

export const never = (): Promise<never> => new Promise(() => undefined);

/** Every call answers, nobody listens yet and both connections stand. */
export function freshLibrary(): void {
  events.removeAllListeners();
  links.offers.status = 'ready';
  links.takes.status = 'ready';
  for (const call of [...Object.values(queue), ...Object.values(worker)])
    call.mockReset().mockResolvedValue(undefined);
  for (const call of [links.offers.disconnect, links.takes.disconnect]) call.mockReset();
}
