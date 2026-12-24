import { randomUUID } from 'node:crypto';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { onTestFinished } from 'vitest';
import { BullmqDelivery } from '@/common/jobs/work/bullmq';
import { BullmqTicketStore } from '@/common/jobs/work/bullmq/store';
import { SettledDelivery } from './settled-delivery';
import { type TableHarness, tableHarness } from './table-harness';

// Test helper (not a test): processes that share tickets in a real store, over one fake table.

/** Where the real store is; the tests that need one are red without it. */
export function storeUrl(): string {
  const url = process.env.WORK_QUEUE_TEST_URL;
  if (!url) throw new Error('test:queue needs WORK_QUEUE_TEST_URL');
  return url;
}

const OPEN = ['wait', 'prioritized', 'active'] as const;

interface BullmqHarness extends TableHarness {
  /** Tickets that wait or are in hand. */
  open(): Promise<number>;
  /** The store loses all it had, as after a new disk. */
  forget(): Promise<void>;
  /** The store has no room left (true), or room again: for every test that uses it. */
  full(is: boolean): Promise<void>;
}

/** `door`: the address the processes use, when it is not the store's own. */
export function bullmqHarness(url: string, door = url): BullmqHarness {
  const table = tableHarness();
  const prefix = `test:${randomUUID()}`;
  const connection = new Redis(url, { maxRetriesPerRequest: null });
  const queue = new Queue('paper', { connection, prefix });
  const open = async () => {
    const counts = await queue.getJobCounts(...OPEN);
    return OPEN.reduce((sum, state) => sum + (counts[state] ?? 0), 0);
  };
  const forget = async () => {
    const keys = await connection.keys(`${prefix}:*`);
    if (keys.length > 0) await connection.del(keys);
  };
  const full = async (is: boolean) => void (await connection.config('SET', 'maxmemory', +is));
  onTestFinished(async () => {
    await full(false);
    await forget();
    await queue.close();
    connection.disconnect();
  });
  const now = () => new Date(table.nowMs());
  const random = () => 0.5;
  return {
    ...table,
    open,
    forget,
    full,
    process: () => {
      const tickets = new BullmqTicketStore({ url: door, prefix });
      const deps = { store: table.store, tickets, fills: true, now, random };
      return new SettledDelivery(new BullmqDelivery(deps), open);
    },
  };
}
