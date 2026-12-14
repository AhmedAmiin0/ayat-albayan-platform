import type { TablesUpdate } from '@ab/db';
import { backoff, isRetryableWaError, MAX_SEND_ATTEMPTS } from '@ab/shared';
import type { OutboundRow } from '@/modules/messaging/webhook/shared/webhook.repo';
import type { StatusEvent } from '@/modules/messaging/webhook/webhook.events';
import { statusPatch } from './webhook.status';

// Meta may accept a send and fail it later with a «failed» status. When its code names an outage
// or throttling (wa.ts RETRYABLE), nothing reached the family: our row goes back to the queue.

type Row = Pick<OutboundRow, 'status' | 'sent_at' | 'delivered_at' | 'read_at' | 'attempts'>;

const DIGITS = /^\d+$/;

/** Meta's own code naming an outage or throttling; no code («unknown») is never retried. */
const outageCode = (code: string | null): boolean =>
  code !== null && DIGITS.test(code) && isRetryableWaError(Number(code));

/** Sent by our sender (attempts 0 = sent outside the app, never ours to resend), tries left. */
const triesLeft = (row: Row): boolean => row.attempts > 0 && row.attempts < MAX_SEND_ATTEMPTS;

const retriable = (row: Row, e: StatusEvent): boolean =>
  e.status === 'failed' && outageCode(e.errorCode) && triesLeft(row);

/**
 * Queued again after Meta failed its send: its old wamid stays until the next send replaces it,
 * so any status that still matches the row is of the dead send and never moves it.
 */
const awaitingRetry = (row: Row): boolean => row.status === 'queued' && row.attempts > 0;

const nextTry = (row: Row, e: StatusEvent): string =>
  new Date(e.at.getTime() + backoff(row.attempts)).toISOString();

/**
 * statusPatch, except a «failed» with an outage code on our row with tries left: queued again
 * after the backoff, Meta's code and text kept for the inbox, the try counted.
 */
export function deliveryPatch(row: Row, e: StatusEvent): TablesUpdate<'messages'> | null {
  if (awaitingRetry(row)) return null;
  const patch = statusPatch(row, e);
  const retry = patch !== null && retriable(row, e);
  return retry ? { ...patch, status: 'queued', next_attempt_at: nextTry(row, e) } : patch;
}
