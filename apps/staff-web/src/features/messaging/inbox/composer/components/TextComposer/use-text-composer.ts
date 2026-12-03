import { stripCorrectionPrefix } from '@ab/shared';
import { useIsMutating } from '@tanstack/react-query';
import { useId, useSyncExternalStore } from 'react';
import { usePhone } from '@ab/web-kit';
import { sendsOnKey } from '@/features/messaging/inbox/composer/lib/composer-keys';
import { useAutoGrow } from '@/features/messaging/inbox/composer/lib/use-auto-grow';
import {
  getDraft,
  keepsFailed,
  setDraft,
  subscribeDrafts,
} from '@/features/messaging/inbox/composer/lib/draft-store';
import {
  correctionPrefixes,
  useTextSend,
} from '@/features/messaging/inbox/composer/lib/use-text-send';
import {
  useEditTarget,
  useReplyTarget,
} from '@/features/messaging/inbox/composer/lib/use-reply-target';
import { boxAttrs, composerError, failedLine, isTooLong, localError } from './text-composer-state';
import type { TextComposerProps, TextComposerState } from './TextComposer.types';
import { textSubmit } from './text-submit';

/** The box's tallest height (about five lines), then it scrolls. */
const COMPACT_MAX_PX = 128;

export function useTextComposer({ phone, extras }: TextComposerProps): TextComposerState {
  const errorId = useId();
  const desktop = !usePhone();
  const draft = useSyncExternalStore(subscribeDrafts, () => getDraft(phone));
  const area = useAutoGrow(draft.text, COMPACT_MAX_PX);
  const reply = useReplyTarget(area);
  const fix = useEditTarget(area);
  const text = draft.text;
  const send = useTextSend(phone, {
    replyDone: reply.done,
    editDone: fix.done,
    settled: () => area.current?.focus(),
  });
  const pending = useIsMutating({ mutationKey: ['inbox-send', phone] }) > 0;
  const correcting = !!fix.correctsId;
  const tooLong = isTooLong(text, correcting);
  const failed = failedLine({ failed: draft.failed, text, pending });
  const error = composerError({ tooLong, failed, local: localError(send, pending) });
  // In edit mode a text that is only the correction prefix is empty (400 empty_correction).
  const words = stripCorrectionPrefix(correcting ? correctionPrefixes() : [], text);
  const blocked = !words || tooLong || pending;
  const links = { replyTo: reply.replyTo, correctsId: fix.correctsId, editSession: fix.session };
  const submit = textSubmit({ phone, draft, blocked, links, extras, mutate: send.mutate });
  const write = (next: string) => {
    const { failed: last } = getDraft(phone);
    setDraft(phone, { text: next, failed: keepsFailed(last, next) ? last : null });
  };
  return {
    area,
    errorId,
    text,
    error,
    box: boxAttrs({ error, errorId, desktop }),
    blocked,
    pending,
    write,
    onSubmit: (e) => {
      e.preventDefault();
      submit();
    },
    // Desktop: Enter sends, Shift+Enter is a new line. Phones: Enter is a new line.
    // Ctrl/⌘+Enter always sends.
    onKeyDown: (e) => {
      if (extras?.onKey?.(e) || !sendsOnKey(e, desktop)) return;
      e.preventDefault();
      submit();
    },
  };
}
