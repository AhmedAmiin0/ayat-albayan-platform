import { isRetryableWaError, retryAt } from '@ab/shared';
import type { OutboundRow } from '@/modules/messaging/webhook/shared/webhook.repo';
import type { StatusEvent } from '@/modules/messaging/webhook/webhook.events';
import { statusPatch } from './webhook.status';
import { windowPatch } from './status-window';

// Meta may accept a send and fail it later with a «failed» status. When its code names an outage
// or throttling (wa.ts RETRYABLE), nothing reached the family: our row goes back to the queue.

type Row = Pick<
  OutboundRow,
  | 'status'
  | 'sent_at'
  | 'delivered_at'
  | 'read_at'
  | 'attempts'
  | 'expires_at'
  | 'line'
  | 'created_by'
  | 'sent_by_teacher_id'
  | 'template_key'
  | 'interactive_payload'
>;

const DIGITS = /^\d+$/;

/** Meta's own code naming an outage or throttling; no code («unknown») is never retried. */
const outageCode = (code: string | null): boolean =>
  code !== null && DIGITS.test(code) && isRetryableWaError(Number(code));

/** attempts 0 = sent outside the app: never ours to resend. */
const retriable = (row: Row, e: StatusEvent): boolean =>
  e.status === 'failed' && outageCode(e.errorCode) && row.attempts > 0;

/**
 * Queued again after Meta failed its send: its old wamid stays until the next send replaces it,
 * so any status that still matches the row is of the dead send and never moves it.
 */
const awaitingRetry = (row: Row): boolean => row.status === 'queued' && row.attempts > 0;

/** retryAt: while tries are left and before the row's expiry; else it fails and is pushed now. */
function nextTry(row: Row, e: StatusEvent): string | null {
  const { attempts, expires_at: until } = row;
  return retriable(row, e) ? retryAt({ attempts, now: e.at, until }) : null;
}

type Patch = ReturnType<typeof statusPatch>;

const retried = (patch: NonNullable<Patch>, next: string | null): Patch =>
  next ? { ...patch, status: 'queued', next_attempt_at: next } : patch;

/**
 * statusPatch, except a «failed» on our row that is a staff chat text refused for the window
 * (held, status-window.ts) or that names an outage: queued again after the backoff, Meta's code
 * and text kept for the inbox.
 */
export function deliveryPatch(row: Row, e: StatusEvent): Patch {
  if (awaitingRetry(row)) return null;
  const patch = statusPatch(row, e);
  return patch && (windowPatch(row, e) ?? retried(patch, nextTry(row, e)));
}
