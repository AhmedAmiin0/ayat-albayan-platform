import { correctionBody, stripCorrectionPrefix, type ThreadText } from '@ab/shared';
import { HttpStatus } from '@nestjs/common';
import { ar, BUNDLES } from '@/common/infra/i18n/server-text';
import { httpError } from '@/common/http/errors';

/**
 * What a text send's checks read of the STORED row (never its rendered view: a hidden row
 * shows no body, review of #694 follow-up item 1): its body, link and own text.
 */
interface CorrectionEcho {
  body: string | null;
  corrects_id: string | null;
  /** The text staff typed, without any prefix (null: a correction sent before it was kept). */
  correction_text: string | null;
}

/** The prefixes the API may put in front now: the admins' live wording, then the bundled one. */
const prefixes = (): [string, string] => [
  ar.inbox.correction.prefix,
  BUNDLES.ar.inbox.correction.prefix,
];

/** The correction's own text: `text` without any prefix the API puts in front today. */
export const ownText = (text: string): string => stripCorrectionPrefix(prefixes(), text);

/** The prefix the row was really sent under: its body minus its own text ('' when unknown). */
const usedPrefix = (row: CorrectionEcho, own: string): string => {
  const body = row.body ?? '';
  return body.endsWith(own) ? body.slice(0, body.length - own.length) : '';
};

/**
 * The kept text compared exactly (items 2-3): the request's text without today's prefixes or the
 * one the row was sent under, so an admin's rewording never turns an exact retry into a new send,
 * while a shortened text under the pinned id is never taken as sent.
 */
const sameOwnText = (row: CorrectionEcho, own: string, text: string): boolean =>
  stripCorrectionPrefix([...prefixes(), usedPrefix(row, own)], text) === own;

/** A row sent before correction_text was kept: its body under the live or the bundled prefix. */
const sameBody = (row: CorrectionEcho, text: string): boolean => {
  const [live, bundled] = prefixes();
  const bodies = [correctionBody(live, text, [bundled]), correctionBody(bundled, text, [live])];
  return bodies.some((b) => b.trim() === (row.body ?? '').trim());
};

const sameCorrection = (row: CorrectionEcho, text: string): boolean =>
  row.correction_text === null ? sameBody(row, text) : sameOwnText(row, row.correction_text, text);

/** A plain text is stored as it was sent, only trimmed. */
const samePlainText = (row: CorrectionEcho, text: string): boolean =>
  row.body !== null && row.body.trim() === text.trim();

/**
 * Decided from the stored row, so a retry after a lost answer is never a new send: the sender may
 * not be able to tell from the answer, whose body hides from a teacher a phone number she typed.
 */
export function sameRequest(row: CorrectionEcho | undefined, input: ThreadText): boolean {
  if (!row || row.corrects_id !== (input.correctsId ?? null)) return false;
  return (row.corrects_id ? sameCorrection : samePlainText)(row, input.text);
}

/** A replayed send carries the server's word on whether it is this request. */
export function withSameRequest<S extends { echo?: CorrectionEcho; replayed: boolean }>(
  sent: S,
  input: ThreadText,
): S & { sameRequest?: boolean } {
  return sent.replayed ? { ...sent, sameRequest: sameRequest(sent.echo, input) } : sent;
}

interface ReplyContext {
  reply_to_wa_id?: string | null;
}

/** From another line WhatsApp has no reply context, so the family sees a bare correction. */
export function assertRepliesToOriginal(correctsId: string | undefined, reply: ReplyContext): void {
  const bare = Boolean(correctsId) && !reply.reply_to_wa_id;
  if (bare) throw httpError(HttpStatus.CONFLICT, 'correction_other_number');
}
