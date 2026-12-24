import type { Logger } from '@nestjs/common';
import Redis, { type RedisOptions } from 'ioredis';

/** What one answer of the store may take; after it the round goes on without the store. */
export const STORE_LIMIT_MS = 2_000;

const COMMON: RedisOptions = {
  connectTimeout: 1_000,
  // Keep reconnecting for as long as the process lives, at most every 10 s.
  retryStrategy: (times) => Math.min(times * 1_000, 10_000),
};

/** Fails at once while the store is away, so an offer never waits for it. */
const OFFERS: RedisOptions = {
  ...COMMON,
  enableOfflineQueue: false,
  commandTimeout: STORE_LIMIT_MS,
  maxRetriesPerRequest: 1,
};

/** Waits for the next ticket as long as it takes: BullMQ asks for exactly this. */
const TAKES: RedisOptions = { ...COMMON, maxRetriesPerRequest: null };

/** One line when the store goes and one when it is back; the address holds a password: never told. */
function tellOnce(connection: Redis, log: Pick<Logger, 'log' | 'warn'>): void {
  let away = false;
  connection.on('error', () => {
    if (!away) log.warn('the queue store is away: work goes on from the table');
    away = true;
  });
  connection.on('ready', () => {
    if (away) log.log('the queue store is back');
    away = false;
  });
}

export function connectQueueStore(
  url: string,
  log: Pick<Logger, 'log' | 'warn'>,
): { offers: Redis; takes: Redis } {
  const offers = new Redis(url, OFFERS);
  const takes = new Redis(url, TAKES);
  tellOnce(offers, log);
  takes.on('error', () => undefined);
  return { offers, takes };
}
