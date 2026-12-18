import { useIsMutating } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { requestId } from '@/core/lib/http/request-id';
import { chatSendError } from '@/inbox/thread/send/send-error';
import { targetKey, useTextTarget } from '@/inbox/composer/edit/text-target';
import { useSendStagedFile } from '@/inbox/saved-replies/hooks/send-staged';
import type { StagedFile } from '@/inbox/saved-replies/hooks/use-saved-reply';
import { fileError } from './send-file';
import { type Outgoing, sendKey, useSendMessage } from '@/inbox/thread/hooks/use-thread';
import { useBoxId } from '@/inbox/thread/send/box-id';
import { firstPart, sendRestInParts } from '@/inbox/thread/send/long-send';
import { PINS, useReplayed } from '@/inbox/thread/send/pinned-send';
import { t } from '@ab/mobile-kit';

/** One template draft = one key + params: re-sending it after an error keeps its clientRequestId. */
const draftOf = (out: Outgoing): string =>
  out.kind === 'template' ? JSON.stringify([out.key, out.params, out.lessonId]) : '';

/** The same template and params reuse their id, so a lost answer never sends twice. */
export function useTemplateId() {
  const last = useRef<{ draft: string; id: string } | null>(null);
  const of = (out: Outgoing): string => {
    const draft = draftOf(out);
    const id = last.current?.draft === draft ? last.current.id : requestId();
    last.current = { draft, id };
    return id;
  };
  /** Once the API took it: forget the id, then `done` (the reopen's carried draft is cleared). */
  const sent = (done?: () => void) => {
    last.current = null;
    done?.();
  };
  return { of, sent };
}

interface ComposerSendInput {
  phone: string;
  text: string;
  setText: (next: string | ((now: string) => string)) => void;
  /** A picked saved reply's file: sent after the text, through the chat's own file send. */
  staged: StagedFile | null;
  clearStaged: () => void;
}

type StagedInput = Pick<ComposerSendInput, 'phone' | 'staged' | 'clearStaged'>;

/** A picked saved reply's file, sent through the chat's own file send after the text. */
function useStagedSend({ phone, staged, clearStaged }: StagedInput) {
  const sendStaged = useSendStagedFile(phone);
  // The chip as it is now, not as it was at the tap: removed or replaced meanwhile → not this file.
  const stagedNow = useRef(staged);
  useEffect(() => {
    stagedNow.current = staged;
  }, [staged]);
  const sendFile = (file: StagedFile | null) => {
    if (!file) return;
    const still = () => stagedNow.current?.requestId === file.requestId;
    sendStaged.mutate(file, { onSuccess: () => still() && clearStaged() });
  };
  const fileAfter = (tapped: string | undefined) => {
    const now = stagedNow.current;
    if (now && now.requestId === tapped) sendFile(now);
  };
  return { sendStaged, sendFile, fileAfter };
}

/** A lost answer never sends twice; a refused text returns to the box, a file waits in its chip. */
export function useComposerSend({ phone, text, setText, staged, clearStaged }: ComposerSendInput) {
  const send = useSendMessage(phone);
  // Only one send per chat at a time, including the quote sheet's.
  const inFlight = useIsMutating({ mutationKey: sendKey(phone) }) > 0;
  const { sendStaged, sendFile, fileAfter } = useStagedSend({ phone, staged, clearStaged });
  const boxId = useBoxId(phone);
  const replayed = useReplayed('box', phone);
  const target = useTextTarget();
  const templateId = useTemplateId();
  const sendTemplate = (out: Outgoing, done?: () => void) =>
    send.mutate({ out, id: templateId.of(out) }, { onSuccess: () => templateId.sent(done) });
  const sendText = () => {
    if (inFlight || send.isPending || sendStaged.isPending) return;
    const body = text.trim();
    const tapped = staged?.requestId;
    if (target.bare(body)) return sendFile(staged);
    setText('');
    const { head, rest } = firstPart(body);
    const out = target.out(head);
    const session = target.session;
    const id = boxId.take(body, targetKey(out));
    // Hook-level (useSendMessage) puts the whole text back after no answer or a refusal, pins or
    // releases the id, and on a replay of the first message brings the edit back (docs/44 M1).
    const first = () => {
      boxId.sent();
      if (PINS.box.replayed(phone)) return;
      target.sent(out, session);
      const done = () => fileAfter(tapped);
      sendRestInParts({ phone, rest, send: (input) => send.mutateAsync(input), done });
    };
    void send.mutateAsync({ out, id, pin: 'box', whole: body }).then(first, () => undefined);
  };
  const sendLine = send.isError ? chatSendError(send.error) : null;
  const textLine = replayed ? t.inbox.error.send_replayed : sendLine;
  const errors = [textLine, sendStaged.isError ? fileError(sendStaged.error) : null];
  const pending = inFlight || send.isPending || sendStaged.isPending;
  // A box with only the correction prefix, or no room for it, has nothing to send (#694).
  return { sendTemplate, sendText, renew: boxId.renew, errors, pending, blocked: target.blocked(text) };
}

/** The failures under the box: the text's always; the file's only while the window is open. */
export function errorLines(input: { errors: (string | null)[]; fileError: string | null; open: boolean }): string[] {
  const [text, staged] = input.errors;
  const lines = input.open ? [text, input.fileError, staged] : [text];
  return lines.filter((l): l is string => !!l);
}
