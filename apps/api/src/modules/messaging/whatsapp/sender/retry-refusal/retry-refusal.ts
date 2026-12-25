import {
  APP_SEND_UNCONFIRMED,
  isBroadcastRow,
  isHoldFailure,
  JOB_DROPPED,
  messageExpired,
  sendUnconfirmed,
  type RetryRefusal,
} from '@ab/shared';
import { AUTO_OFF } from '@/modules/messaging/whatsapp/sender/hold/automatic';
import { staleDrop } from '@/modules/messaging/whatsapp/sender/send-stale';
import type { RetryContext, RetryRow } from './retry-refusal.types';

type Refuses = (row: RetryRow, ctx: RetryContext) => boolean;

/** crm-confirm waits 2 min and runs every 5: two passes have looked by then (docs/19). */
const CHECKING_MS = 10 * 60_000;

/** Codes a staff retry never reopens: handed to WhatsApp, or dropped by the job that wrote it. */
const CLOSED_CODES: ReadonlySet<string | null> = new Set([APP_SEND_UNCONFIRMED, JOB_DROPPED]);

/** Not failed, a calls-number row (docs/28 §10: staff ask again), or a closed code. */
const closed: Refuses = (r) =>
  r.status !== 'failed' || r.line === 'calls' || CLOSED_CODES.has(r.error_code);

/** A held row while automatic messages are still OFF would be held again at once. */
const autoOff: Refuses = (r, ctx) => r.error_code === AUTO_OFF.code && !ctx.automaticOn;

/** A held text's retry restarts its 7-day hold and requeue clears its deadline: never expired. */
const expired: Refuses = (r, ctx) =>
  !isHoldFailure(r.error_code) &&
  messageExpired({
    templateKey: r.template_key,
    expiresAt: r.expires_at,
    lessonStartsAt: r.lesson?.starts_at ?? null,
    now: ctx.now,
  });

/** The worker's own stale rules: a retry it would drop at send time is refused instead. */
const stale: Refuses = (r) =>
  staleDrop({ ...r, lesson: r.lesson ?? null, lead: r.lead ?? null }) !== null;

/** A resend before crm-confirm looked could send it twice. */
const beingChecked: Refuses = (r, ctx) =>
  ctx.viaCrm &&
  sendUnconfirmed(r.status, r.error_code) &&
  r.wa_message_id === null &&
  ctx.now.getTime() - Date.parse(r.updated_at) < CHECKING_MS;

const REFUSALS: readonly (readonly [RetryRefusal, Refuses])[] = [
  // docs/77-crm-campaigns-plan rule 12: a campaign row may have arrived; the next campaign retries.
  ['broadcast_row', (r) => isBroadcastRow(r)],
  ['not_retryable', closed],
  ['auto_off', autoOff],
  ['expired', expired],
  ['stale', stale],
  ['uncertain_checking', beingChecked],
];

/** The first reason this failed row cannot succeed if retried now, or null. */
export function refusalOf(row: RetryRow, ctx: RetryContext): RetryRefusal | null {
  return REFUSALS.find(([, refuses]) => refuses(row, ctx))?.[0] ?? null;
}
