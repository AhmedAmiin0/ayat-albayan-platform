import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import * as library from 'bullmq';
import Redis from 'ioredis';
import { expect, onTestFinished, vi } from 'vitest';
import { BullmqDelivery } from '@/common/jobs/work/bullmq';
import { BullmqTicketStore } from '@/common/jobs/work/bullmq/store';
import { SettledDelivery } from './settled-delivery';
import type { TicketCounts } from './settled-delivery.types';
import { type TableHarness, tableHarness } from '@/common/jobs/work/testing/table-harness';

// Test helper (not a test): processes that share tickets in a real store, over one fake table.

/** Where the real store is; the tests that need one are red without it. */
export function storeUrl(): string {
  const url = process.env.WORK_QUEUE_TEST_URL;
  if (!url) throw new Error('test:queue needs WORK_QUEUE_TEST_URL');
  return url;
}

interface BullmqHarness extends TableHarness {
  tickets(): Promise<TicketCounts>;
  /** So many started processes reach the store: from here on a look offers tickets. */
  connected(processes: number): Promise<void>;
  /** The store loses all it had, as after a new disk. */
  forget(): Promise<void>;
  /** The store has no room left (true), or room again: for every test that uses it. */
  full(is: boolean): Promise<void>;
  /** The store reads but writes nothing (true), as one whose disk fails: for every test, too. */
  readOnly(is: boolean): Promise<void>;
  /** Commands that the store refused while it was read only, since it started. */
  refusals(): Promise<number>;
}

/** `door`: the address the processes use, when it is not the store's own. */
export function bullmqHarness(url: string, door = url): BullmqHarness {
  const table = tableHarness();
  const prefix = `test:${randomUUID()}`;
  const connection = new Redis(url, { maxRetriesPerRequest: null });
  const queue = new library.Queue('paper', { connection, prefix });
  const tickets = async (): Promise<TicketCounts> => {
    const waiting = await queue.getJobCountByTypes('wait', 'prioritized');
    return { waiting, inHand: await queue.getActiveCount() };
  };
  const connected = async (processes: number) => {
    const all = async () => expect(await queue.getWorkersCount()).toBe(processes);
    await vi.waitFor(all, { timeout: 5_000 });
    // The connection that offers was opened just before the one that is counted.
    await sleep(50);
  };
  const refusals = async () => {
    const stats = await connection.info('errorstats');
    return Number(/errorstat_NOREPLICAS:count=(\d+)/.exec(stats)?.[1] ?? 0);
  };
  const forget = async () => {
    const keys = await connection.keys(`${prefix}:*`);
    if (keys.length > 0) await connection.del(keys);
  };
  const full = async (is: boolean) => void (await connection.config('SET', 'maxmemory', +is));
  const readOnly = async (is: boolean) =>
    void (await connection.config('SET', 'min-replicas-to-write', +is));
  onTestFinished(async () => {
    await full(false);
    await readOnly(false);
    await forget();
    await queue.close();
    connection.disconnect();
  });
  const now = () => new Date(table.nowMs());
  const random = () => 0.5;
  return {
    ...table,
    tickets,
    connected,
    forget,
    full,
    readOnly,
    refusals,
    process: () => {
      const shared = new BullmqTicketStore({ url: door, prefix }, library);
      const deps = { store: table.store, tickets: shared, fills: true, now, random };
      return new SettledDelivery(new BullmqDelivery(deps), tickets);
    },
  };
}
