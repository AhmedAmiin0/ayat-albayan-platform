import {
  AWAITING_REPLY,
  HOLD_DAYS,
  isReactionPayload,
  isWaWindowClosed,
  restrictedMay,
  type TemplateView,
  type WaLine,
} from '@ab/shared';
import { WaError } from '@/modules/messaging/whatsapp/whatsapp.types';
import type { DueMessage } from '@/modules/messaging/whatsapp/sender/sender.due';
import { answeredLine, type LineInbounds } from './reopen-line';

// The 24 h window's pure rules: which refusal is the window, which row the
// window holds, which template may reopen it, and which held rows the family has answered.

/** How long a text waits for the family's reply, from when it was written. */
export const HOLD_MS = HOLD_DAYS * 24 * 60 * 60_000;

/**
 * Kapso's own refusal (HTTP 422, no Meta code): «Cannot send non-template messages outside the
 * 24-hour window.»
 */
const KAPSO_WINDOW_TEXT = /outside (of )?the 24[- ]hour window/i;
const KAPSO_WINDOW_STATUS = 422;

const kapsoWindow = (e: WaError): boolean =>
  e.info.status === KAPSO_WINDOW_STATUS &&
  KAPSO_WINDOW_TEXT.test(`${e.message} ${e.info.details ?? ''}`);

/** WhatsApp refused free text outside the 24 h window: Meta's 131047 / 470, or Kapso's 422. */
export function isWindowClosedError(error: unknown): boolean {
  if (!(error instanceof WaError)) return false;
  return isWaWindowClosed(error.info.code) || kapsoWindow(error);
}

/** The row fields the hold reads. */
type HoldRow = Pick<
  DueMessage,
  'template_key' | 'created_by' | 'sent_by_teacher_id' | 'interactive_payload'
>;

/** A text written by a staff member: not a job's row, not a teacher's (docs/19). */
const staffWritten = (row: HoldRow): boolean => row.created_by !== null && !row.sent_by_teacher_id;

/** A session message (no template) that is not a reaction. */
const sessionMessage = (row: HoldRow): boolean =>
  row.template_key === null && !isReactionPayload(row.interactive_payload ?? null);

/**
 * The only rows the window holds: a staff member's own session message (text, file, forward,
 * payment link) leaving from the chat line. A teacher's text, a job's row, a template, a reaction
 * or another line keeps today's path (a window refusal fails it, never retried).
 */
export function holdable(row: HoldRow, line: WaLine): boolean {
  return line === 'chat' && staffWritten(row) && sessionMessage(row);
}

const URL_PARAM = '{{1}}';
const needsNoValue = (t: TemplateView): boolean =>
  t.params.length === 0 && !t.buttons.some((b) => b.type === 'url' && b.url.includes(URL_PARAM));

/**
 * The `chat_reopen_template` rule: an approved template of the chat line that
 * a restricted role may send (sales_starter, never a PDF or own-button one), with no variables.
 * Anything else (unset, unknown, pending, another line, variables) reopens nothing.
 */
export function reopenUsable(t: TemplateView | null): boolean {
  return t?.line === 'chat' && restrictedMay(t) && needsNoValue(t);
}

/** What a due row marked AWAITING_REPLY needs: held now, failed (its 7 days are over), or none. */
type HeldStep = 'hold' | 'expire' | null;

type HeldDue = Pick<DueMessage, 'error_code' | 'expires_at'>;

/**
 * A due AWAITING_REPLY row: no deadline yet = the inbox just queued it after the window (hold it);
 * a deadline = it came due at its deadline (next_attempt_at = expires_at): it expires.
 */
export function heldStep(row: HeldDue): HeldStep {
  if (row.error_code !== AWAITING_REPLY) return null;
  return row.expires_at === null ? 'hold' : 'expire';
}

/** A held (or just queued) row as the release reads it. */
export interface WaitingRow {
  id: string;
  phone_e164: string;
  created_at: string;
  /** When it was held (null: queued by the inbox, not held yet: its created_at counts). */
  scheduled_for: string | null;
  /** Never orphaned, since no template was asked for. */
  error_text: string | null;
  /** Its deadline, set by the hold: null = not held yet (the inbox's enqueue, a staff retry). */
  expires_at: string | null;
  sent_by_teacher_id?: string | null;
}

const TEACHER_HEARS = { last_notifications_inbound_at: null };

/** A teacher's text keeps its pinned chat number (docs/71 Part 2): only a chat answer counts. */
const heardBy = (r: WaitingRow, seen: LineInbounds): LineInbounds =>
  r.sent_by_teacher_id ? { ...seen, ...TEACHER_HEARS } : seen;

/** WhatsApp's reply window: an older answer opens nothing now. */
const WINDOW_MS = 24 * 60 * 60_000;

/** After the hold began and within the window still open now. */
const answerSince = (r: WaitingRow, now: number): number =>
  Math.max(Date.parse(r.scheduled_for ?? r.created_at), now - WINDOW_MS);

const answerOf = (r: WaitingRow, seen: LineInbounds | undefined, now: number): WaLine | null =>
  seen ? answeredLine(heardBy(r, seen), answerSince(r, now)) : null;

/**
 * The held rows answered after their hold began and within 24 h of now, by the number answered
 * on (answeredLine: both, the newer). Each row by its own phone only, so a reply never releases
 * another family's text.
 */
export function answered(
  rows: readonly WaitingRow[],
  inbounds: ReadonlyMap<string, LineInbounds>,
  now: Date,
): Record<WaLine, string[]> {
  const out: Record<WaLine, string[]> = { chat: [], notifications: [] };
  for (const r of rows) {
    const line = answerOf(r, inbounds.get(r.phone_e164), now.getTime());
    if (line) out[line].push(r.id);
  }
  return out;
}
