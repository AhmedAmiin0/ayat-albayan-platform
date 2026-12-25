import { isCorrectable, mayCorrect, type ThreadText, WA_TEXT_MAX } from '@ab/shared';
import { HttpStatus } from '@nestjs/common';
import { ar } from '@/common/infra/i18n/server-text';
import { losesPhone } from '@/common/rules/phone-mask';
import { ownText } from './correction-checks';
import type { CorrectionRepo, CorrectionTarget } from './correction.repo';
import type { SendFrom } from '@/modules/messaging/inbox/threads/thread-quotes';
import { httpError } from '@/common/http/errors';

/** The send as the service needs it: its phone, input, author and base role. */
interface CorrectionSend {
  phone: string;
  input: ThreadText;
  actorId: string;
  /** The sender's base role: an admin corrects anyone's text. */
  role?: string | null;
}

interface Corrected<S extends CorrectionSend> {
  send: S;
  /** corrects_id and the text without its prefix (an exact retry is recognised, #694 follow-up). */
  row: { corrects_id?: string; correction_text?: string };
  /** The original's number (absent: not a correction). */
  about?: SendFrom;
}

/** The rule reads the row as a view would: a wamid = WhatsApp knows it (a reply can name it). */
const asCorrectable = (row: CorrectionTarget) => ({
  ...row,
  replyable: row.wa_message_id !== null,
  hidden: row.hidden_at,
  deleted: Boolean(row.deleted_at),
});

/**
 * 400 correction_not_in_thread / not_correctable (a correction too: staff correct the original
 * again, review of #694), 403 not_your_message; else the row.
 */
export function checkTarget(row: CorrectionTarget | null, s: CorrectionSend): CorrectionTarget {
  if (row?.phone_e164 !== s.phone) {
    throw httpError(HttpStatus.BAD_REQUEST, 'correction_not_in_thread');
  }
  if (!isCorrectable(asCorrectable(row))) {
    throw httpError(HttpStatus.BAD_REQUEST, 'not_correctable');
  }
  if (!mayCorrect(row.created_by, { id: s.actorId, role: s.role ?? null })) {
    throw httpError(HttpStatus.FORBIDDEN, 'not_your_message');
  }
  return row;
}

/** The admins' prefix is added once and a typed one dropped; 400 when empty or too long. */
function bodyOf(own: string): string {
  const prefix = ar.inbox.correction.prefix;
  const body = `${prefix}${own}`;
  const refusal = refusalOf(body, prefix);
  if (refusal) throw httpError(HttpStatus.BAD_REQUEST, refusal);
  return body;
}

/** Why the family's body cannot go, by the first rule it breaks; none = undefined. */
const refusalOf = (body: string, prefix: string): string | undefined =>
  [
    { code: 'empty_correction', breaks: body === prefix },
    { code: 'too_long', breaks: body.length > WA_TEXT_MAX },
  ].find((r) => r.breaks)?.code;

/** A teacher reads a number as «•••», and the family would get those three dots. */
const hidesNumber = (row: CorrectionTarget, s: CorrectionSend): boolean =>
  s.role === 'teacher' && losesPhone(row.body ?? '', s.input.text);

/** A correction is a new text replying to the original, linked by corrects_id. */
export async function correctionOf<S extends CorrectionSend>(
  repo: CorrectionRepo | undefined,
  s: S,
): Promise<Corrected<S>> {
  const id = s.input.correctsId;
  if (!id) return { send: s, row: {} };
  if (!repo) throw new Error('CorrectionRepo is not provided');
  const row = checkTarget(await repo.target(id), s);
  if (hidesNumber(row, s)) throw httpError(HttpStatus.BAD_REQUEST, 'number_hidden');
  const own = ownText(s.input.text);
  const input = { ...s.input, text: bodyOf(own), replyToMessageId: row.id };
  const about = { line: row.line, number_id: row.number_id };
  return { send: { ...s, input }, row: { corrects_id: row.id, correction_text: own }, about };
}
