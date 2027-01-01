import type { Queue, Worker } from 'bullmq';

/** The classes of the library: loaded only in a process that uses them. */
export interface QueueLibrary {
  Queue: typeof Queue;
  Worker: typeof Worker;
}

export interface QueueStoreAddress {
  url: string;
  /** Of every key; tests use one of their own. */
  prefix?: string | undefined;
}
