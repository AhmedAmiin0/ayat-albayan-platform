import { CORRECTION_PREFIX_ROOM, stripCorrectionPrefix, WA_TEXT_MAX } from '@ab/shared';
import { useIsMutating } from '@tanstack/react-query';
import { useId, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { usePhone, t } from '@ab/web-kit';
import type { ComposerExtras } from '@/features/messaging/inbox/composer/lib/composer-extras';
import { sendsOnKey } from '@/features/messaging/inbox/composer/lib/composer-keys';
import { ComposerError } from './ComposerError';
import { ComposerBox } from '@/features/messaging/inbox/composer/components/ComposerBox';
import { getDraft, keepsFailed, setDraft, subscribeDrafts } from '@/features/messaging/inbox/composer/lib/draft-store';
import { correctionPrefixes, useTextSend } from '@/features/messaging/inbox/composer/lib/use-text-send';
import { sendInParts } from '@/features/messaging/inbox/composer/lib/send-parts';
import { ReplyStrip } from './ReplyStrip';
import { EditStrip } from './EditStrip';
import { sendErrorCodeText, sendErrorText } from '@/features/messaging/inbox/composer/lib/send-error';
import {
  useEditTarget,
  useReplyTarget,
} from '@/features/messaging/inbox/composer/lib/use-reply-target';

export interface TextComposerProps {
  phone: string;
  /** The chat's tools in the row under the box (template toggle, paperclip, quote, replies). */
  leading?: ReactNode;
  extras?: ComposerExtras;
}

/** A failed send keeps its clientRequestId; only the same text resent reuses it (rule 8). */
export function TextComposer({ phone, leading, extras }: TextComposerProps) {
  const errorId = useId();
  const formId = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const desktop = !usePhone();
  const draft = useSyncExternalStore(subscribeDrafts, () => getDraft(phone));
  const reply = useReplyTarget(area);
  const fix = useEditTarget(area);
  const text = draft.text;
  const write = (next: string) => {
    const { failed } = getDraft(phone);
    setDraft(phone, { text: next, failed: keepsFailed(failed, next) ? failed : null });
  };
  const mutationKey = ['inbox-send', phone];
  const send = useTextSend(phone, {
    replyDone: reply.done,
    editDone: fix.done,
    settled: () => area.current?.focus(),
  });
  const pending = useIsMutating({ mutationKey }) > 0;
  // A correction is one message with the API's prefix (threadTextSchema); a reply longer than one
  // WhatsApp text goes in parts (send-parts).
  const tooLong = Boolean(fix.correctsId) && text.length > WA_TEXT_MAX - CORRECTION_PREFIX_ROOM;
  // The failure's line follows the draft (a box mounted since the send still says why), else this box's.
  // Not a stored session_closed: this box mounts only where a text goes (ComposerPhone), and the
  // closed-window notice replaces it where none can (round 3).
  const stored = draft.failed?.code === 'session_closed' ? null : draft.failed;
  const failedHere = !pending && keepsFailed(stored, text) ? sendErrorCodeText(stored.code) : null;
  const local = send.isError && !pending ? sendErrorText(send.error) : null;
  const error = tooLong ? t.inbox.composer.tooLong : (failedHere ?? local);
  // In edit mode a text that is only the correction prefix is empty (400 empty_correction).
  const words = stripCorrectionPrefix(fix.correctsId ? correctionPrefixes() : [], text);
  const blocked = !words || tooLong || pending;
  const submit = () => {
    if (blocked) return;
    const links = { replyTo: reply.replyTo, correctsId: fix.correctsId, editSession: fix.session };
    const after = extras?.onSubmit?.();
    sendInParts({ phone, draft, body: text.trim(), links, after, mutate: send.mutate });
  };
  const field = {
    ...extras?.boxProps,
    label: t.inbox.composer.messageLabel,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
    placeholder: desktop ? t.inbox.composer.placeholderDesktop : t.inbox.composerTools.writeReply,
    value: text,
    onChange: (e: { target: { value: string } }) => write(e.target.value),
    // Desktop: Enter sends, Shift+Enter is a new line. Phones: Enter is a new line. Ctrl/⌘+Enter always sends.
    onKeyDown: (e: Parameters<NonNullable<ComposerExtras['onKey']>>[0]) => {
      if (extras?.onKey?.(e) || !sendsOnKey(e, desktop)) return;
      e.preventDefault();
      submit();
    },
  };

  return (
    <form
      id={formId}
      className="grid gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <ReplyStrip returnFocus={area} />
      <EditStrip returnFocus={area} />
      {extras?.above}
      <ComposerBox
        field={field}
        fieldRef={area}
        onText={write}
        tools={leading}
        send={{ disabled: blocked, busy: pending }}
        formId={formId}
        invalid={Boolean(error)}
      />
      {error && <ComposerError id={errorId} text={error} />}
    </form>
  );
}
