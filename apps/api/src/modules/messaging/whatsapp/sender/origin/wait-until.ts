import type { DueMessage } from '@/modules/messaging/whatsapp/sender/sender.due';

/** The shortest wait: a row that waits never stays due, so it holds no place in a slow pass. */
const MIN_WAIT_MS = 60_000;

interface WaitInput {
  row: Pick<DueMessage, 'expires_at'>;
  now: Date;
  until: Date;
}

/**
 * When a waiting row comes due again: at least a minute on, and never after its expiry, so an
 * expired row is read once more and ends by itself instead of waiting for ever.
 */
export function waitUntil({ row, now, until }: WaitInput): Date {
  const soonest = Math.max(until.getTime(), now.getTime() + MIN_WAIT_MS);
  const expires = row.expires_at === null ? Number.POSITIVE_INFINITY : Date.parse(row.expires_at);
  return new Date(Math.min(soonest, expires));
}
