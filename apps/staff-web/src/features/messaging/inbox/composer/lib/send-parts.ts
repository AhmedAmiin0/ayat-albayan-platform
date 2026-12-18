import { WA_TEXT_MAX } from '@ab/shared';
import {
  draftGeneration,
  getDraft,
  keptFailed,
  setDraft,
} from '@/features/messaging/inbox/composer/lib/draft-store';
import { ownSendGeneration } from '@/features/messaging/inbox/composer/lib/own-send';
import { textSentOf } from '@/features/messaging/inbox/composer/lib/use-text-send';
import type { PartsSend, TextParts } from './send-parts.types';

/** The seam: the last line break that fits, else the last space, else a hard cut at `max`. */
function seamOf(text: string, max: number): number {
  const fits = text.slice(0, max + 1);
  const seams = [fits.lastIndexOf('\n'), fits.lastIndexOf(' ')];
  return seams.find((at) => at > 0) ?? -1;
}

/**
 * A reply longer than one WhatsApp text (4096) goes as consecutive texts, cut where a reader
 * would: the seam itself is dropped, every other character is kept.
 */
export function splitForSend(text: string, max: number): TextParts {
  if (text.length <= max) return { head: text, rest: '' };
  const seam = seamOf(text, max);
  return seam < 0
    ? { head: text.slice(0, max), rest: text.slice(max) }
    : { head: text.slice(0, seam), rest: text.slice(seam + 1) };
}

/** The rest goes on only while the box still holds it untouched; else she sends it herself. */
function sendRest(send: PartsSend, rest: string): void {
  const draft = getDraft(send.phone);
  if (draft.text !== rest) return;
  sendInParts({ ...send, draft, body: rest, links: {} });
}

/** Sends the first part now; the rest waits in the box and follows once that part went. */
export function sendInParts(send: PartsSend): void {
  const { phone, draft, body } = send;
  const { head, rest } = splitForSend(body, WA_TEXT_MAX);
  const gen = { draft: draftGeneration(), own: ownSendGeneration() };
  const after = rest ? () => sendRest(send, rest) : send.after;
  setDraft(phone, { text: rest, failed: keptFailed(draft.failed) });
  send.mutate({ ...textSentOf(phone, draft, head), ...send.links, gen, rest, after });
}
