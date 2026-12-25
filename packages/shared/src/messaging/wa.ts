import { backoffDelay, normalizePhone } from '@ab/core';
import { WA_ERROR as E } from '@ab/catalog';
import { APP_SEND_UNCONFIRMED } from './chat/thread-reopen';
import { JOB_DROPPED, REOPEN_NOT_NEEDED } from './message-actions/whatsapp-send';

// WhatsApp Cloud API rules the sender, the webhook and the inbox share (docs/12 §3).

/**
 * Meta's wa_id (bare international digits, «966598917071») → E.164, or null when it is not a
 * phone. The + is added here: wa_id is always international (see the TODO in phone.ts).
 */
export function waIdToE164(waId: string): string | null {
  const digits = waId.replace(/\D/g, '');
  if (!digits) return null;
  const phone = normalizePhone(`+${digits}`);
  return phone.ok ? phone.e164 : null;
}

export const SESSION_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Free text (a session message) is allowed only within 24 h of the contact's last inbound
 * message; after that only an approved template goes out (inbox.sessionClosed).
 */
export function sessionWindowOpen(
  lastInboundAt: Date | string | null | undefined,
  now: Date,
): boolean {
  if (!lastInboundAt) return false;
  const at =
    typeof lastInboundAt === 'string' ? Date.parse(lastInboundAt) : lastInboundAt.getTime();
  if (Number.isNaN(at)) return false;
  return now.getTime() - at < SESSION_WINDOW_MS;
}

/** Tries per message before it is `failed` (reminder_failed): ~2.5 h, past a Meta outage. */
export const MAX_SEND_ATTEMPTS = 6;

const BACKOFF = { baseMs: 60_000, factor: 5, capMs: 60 * 60_000 };

/** Wait before try `attempt + 1`, after `attempt` failed tries: 1 min, 5 min, 25 min, … ≤ 1 h. */
export function backoff(attempt: number): number {
  return backoffDelay(Math.max(1, Math.floor(attempt)) - 1, BACKOFF);
}

/**
 * The next try after `attempts` failed ones; null = none left, or it would come at or after
 * `until` (the row's expiry, a reminder's lesson start): fail now, while the admin can act.
 */
export function retryAt(r: { attempts: number; now: Date; until?: string | null }): string | null {
  const next = r.now.getTime() + backoff(r.attempts);
  const late = r.until ? next >= Date.parse(r.until) : false;
  return r.attempts < MAX_SEND_ATTEMPTS && !late ? new Date(next).toISOString() : null;
}

/**
 * Meta errors worth another try: throttling and Meta-side outages. Everything else (template
 * missing 132001, bad parameters 132000/100, outside the 24 h window 131047, undeliverable
 * 131026, …) fails at once. null = no Meta code (network error, HTTP 5xx) → retry.
 */
const RETRYABLE = new Set<number>([
  E.apiUnknown,
  E.apiService,
  E.appRateLimit,
  E.accountRateLimit,
  E.throughputLimit,
  E.somethingWentWrong,
  E.serviceUnavailable,
  E.spamRateLimit,
  E.pairRateLimit,
  E.serverUnavailable,
]);

export function isRetryableWaError(code: number | null | undefined): boolean {
  return code === null || code === undefined || RETRYABLE.has(code);
}

/**
 * The access token expired or lost its permissions (190, 10, 200): every send fails the same way
 * until an admin fixes it in Business Manager, so the sender stops instead of failing each row.
 */
const AUTH = new Set<number>([E.permissionDenied, E.tokenExpired, E.permissionError]);

export function isWaAuthError(code: number | null | undefined): boolean {
  return code !== null && code !== undefined && AUTH.has(code);
}

/**
 * Account-level billing / eligibility (Meta Cloud API error codes): 131042 «Business eligibility
 * payment issue», no valid payment method on the WABA. Every send fails the same way until the
 * owner fixes billing in Meta, so the sender holds the row instead of failing it (docs/12 §3.3).
 */
const PAYMENT_HOLD = new Set<number>([E.paymentIssue]);

export function isWaPaymentHold(code: number | null | undefined): boolean {
  return code !== null && code !== undefined && PAYMENT_HOLD.has(code);
}

/** The fields of a WhatsApp error that say whether the credential was refused. */
export interface WaAuthInfo {
  code: number | null | undefined;
  status?: number;
  /** The API's tag for a driver's own refused credential ('kapso', docs/19). */
  credential?: string;
}

/**
 * The credential was refused: Meta's code (190 / 10 / 200), or a driver's tag (the API tags a
 * Kapso 401 / 403 on a keyed request as 'kapso', docs/19). A bare HTTP status never counts: Meta
 * stays code-only, and Kapso's credential-free download_url is never tagged (its 401 is expiry).
 */
export function isWaAuthFailure(info: WaAuthInfo | null | undefined): boolean {
  return !!info && (isWaAuthError(info.code) || info.credential !== undefined);
}

/** Codes where a retry can't help; throttling, maintenance and template errors stay retryable. */
const RETRY_POINTLESS = new Set<string>([
  String(E.undeliverable),
  String(E.reEngagement),
  'expired',
  'stale',
  JOB_DROPPED,
  'handed_off',
  // Outside the window on a row that is not held (a teacher's text): only a template reopens it.
  'window_closed',
  // A held text the family never answered: its 7 days are over (a retry would expire at once).
  'hold_expired',
  // A reopen template cancelled because staff sent the held text from WhatsApp themselves.
  REOPEN_NOT_NEEDED,
  // Answered by the sent-from-WhatsApp prompt (docs/19), never a plain retry.
  APP_SEND_UNCONFIRMED,
  // The account, until an admin fixes it in Meta: payment (131042), locked (131031), policy block
  // (368), number not registered (131045, 133010), display name (131037).
  ...[E.paymentIssue, E.accountLocked, E.policyBlocked, E.certificateError].map(String),
  ...[E.numberNotRegistered, E.displayNameNotApproved].map(String),
  // This row: outside the 24 h window (470), marketing turned off (131050), our own number
  // (131021), template values (132000, 132012), template disabled for good (132016), file type (131053).
  ...[E.outsideWindow, E.marketingOptOut, E.sameSenderRecipient].map(String),
  ...[E.paramCountMismatch, E.paramFormatMismatch, E.templateDisabled, E.mediaType].map(String),
]);

export function canRetryCode(code: string | null | undefined): boolean {
  return !RETRY_POINTLESS.has(code ?? '');
}

/** Free text refused: the 24 h window is closed (131047, 470); only a template reopens it. */
export function isWaWindowClosed(code: number | null | undefined): boolean {
  return code === E.reEngagement || code === E.outsideWindow;
}
