import {
  APP_SEND_UNCONFIRMED,
  isHoldFailure,
  messageExpired,
  sendUnconfirmed,
  type RetryRefusal,
} from '@ab/shared';
import type { LessonStatus } from '@ab/catalog';
import type { MessageRow } from './message.mapper';
import {
  AUTO_OFF,
  staleDrop,
  type StaleLead,
} from '@/modules/messaging/whatsapp/sender/send-stale';

type RetryColumns =
  | 'id' | 'direction' | 'status' | 'line' | 'number_id' | 'error_code' | 'attempts'
  | 'media_path' | 'template_key' | 'dedup_key' | 'lesson_id' | 'lead_id' | 'expires_at'
  | 'created_by' | 'wa_message_id' | 'updated_at' | 'phone_e164';

/** What a retry is judged on: the row with its lesson and lead (MessagesRepo.get). */
export type RetryRow = Pick<MessageRow, RetryColumns> & {
  lesson?: { starts_at: string; status: LessonStatus } | null;
  lead?: StaleLead | null;
};

export interface RetryContext {
  automaticOn: boolean;
  /** Server time of the retry. */
  now: Date;
  /** The row went out through the CRM (its number's driver, else its line's). */
  viaCrm: boolean;
}

type Refuses = (row: RetryRow, ctx: RetryContext) => boolean;

/** crm-confirm waits 2 min and runs every 5: two passes have looked by then (docs/19). */
const CHECKING_MS = 10 * 60_000;

/** Not failed, a calls-number row (docs/28 §10: staff ask again) or handed to WhatsApp. */
const closed: Refuses = (r) =>
  r.status !== 'failed' || r.line === 'calls' || r.error_code === APP_SEND_UNCONFIRMED;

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
