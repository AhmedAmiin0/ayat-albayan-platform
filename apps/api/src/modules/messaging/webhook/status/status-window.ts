import type { TablesUpdate } from '@ab/db';
import { isWaLine } from '@ab/catalog';
import { AWAITING_REPLY, isWaWindowClosed } from '@ab/shared';
import { holdable } from '@/modules/messaging/whatsapp';
import type { OutboundRow } from '@/modules/messaging/webhook/shared/webhook.repo';
import type { StatusEvent } from '@/modules/messaging/webhook/webhook.events';

// Meta may accept a staff text and fail it later with 131047 (the 24 h window was closed). It
// then enters the same hold as a send refused at once (sender/window): the worker reads it due,
// queues the reopen template and waits for the family, never failing it.

type Row = Pick<
  OutboundRow,
  | 'attempts'
  | 'line'
  | 'created_by'
  | 'sent_by_teacher_id'
  | 'template_key'
  | 'interactive_payload'
>;

const DIGITS = /^\d+$/;

const windowCode = (code: string | null): boolean =>
  code !== null && DIGITS.test(code) && isWaWindowClosed(Number(code));

/** attempts 0 = sent outside the app: never ours to hold. */
const heldOnRefusal = (row: Row, e: StatusEvent): boolean =>
  e.status === 'failed' &&
  windowCode(e.errorCode) &&
  row.attempts > 0 &&
  isWaLine(row.line) &&
  holdable(row, row.line);

/**
 * The hold's mark, or null when the row is not such a text. expires_at is cleared because the
 * hold reads a deadline as «expire now»; it sets it again from when the text was written.
 */
export function windowPatch(row: Row, e: StatusEvent): TablesUpdate<'messages'> | null {
  if (!heldOnRefusal(row, e)) return null;
  return {
    status: 'queued',
    error_code: AWAITING_REPLY,
    error_text: null,
    expires_at: null,
    next_attempt_at: e.at.toISOString(),
  };
}
