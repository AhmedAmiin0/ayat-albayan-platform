import { splitForSend } from '@ab/client-core';
import { WA_TEXT_MAX } from '@ab/shared';
import {
  draftGeneration,
  getDraft,
  keptFailed,
  setDraft,
} from '@/features/messaging/inbox/composer/lib/draft-store';
import { ownSendGeneration } from '@/features/messaging/inbox/composer/lib/own-send';
import { textSentOf } from '@/features/messaging/inbox/composer/lib/use-text-send';
import type { PartsSend } from './send-parts.types';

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
