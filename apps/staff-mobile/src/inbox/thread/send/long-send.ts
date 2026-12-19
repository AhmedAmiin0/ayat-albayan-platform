import { splitForSend } from '@ab/client-core';
import { WA_TEXT_MAX } from '@ab/shared';
import { requestId } from '@/core/lib/http/request-id';
import { getComposerText, setComposerText } from '@/inbox/composer/draft-store';
import type { RestSend } from './long-send.types';

/** The first part of a reply: longer than one WhatsApp text, the rest follows it. */
export const firstPart = (body: string) => splitForSend(body, WA_TEXT_MAX);

/**
 * A reply longer than one WhatsApp text goes as consecutive texts, each with its own request id,
 * one after the other so they arrive in order. A part that fails puts what was not sent back in
 * the box, unless she typed something else since.
 */
export function sendRestInParts(s: RestSend): void {
  if (s.rest === '') {
    s.done();
    return;
  }
  const { head, rest } = splitForSend(s.rest, WA_TEXT_MAX);
  void s.send({ out: { kind: 'text', text: head }, id: requestId() }).then(
    () => sendRestInParts({ ...s, rest }),
    () => setComposerText(s.phone, getComposerText(s.phone) || s.rest),
  );
}
