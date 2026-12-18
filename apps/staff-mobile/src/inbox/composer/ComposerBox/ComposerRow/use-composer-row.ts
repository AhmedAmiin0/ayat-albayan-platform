import type { TextSpan } from '@ab/core';
import { insertAt, t } from '@ab/mobile-kit';
import { useRef, useState } from 'react';
import { textMax } from '@/inbox/composer/edit/text-target';
import { useEditFocus } from '@/inbox/composer/edit/use-edit-focus';
import { useChatActions } from '@/inbox/thread/hooks/chat-actions';
import { contactName } from '@/inbox/thread/hooks/forward-text';
import type { ComposerRowProps } from '@/inbox/composer/ComposerBox/ComposerBox.types';
import { recordingOf, roundOf, sendOff } from './composer-row.helpers';

const c = t.inbox.composer;

/** An emoji goes in at the caret through onText, so the «/» check runs too. */
export function useComposerRow({ p, voice }: ComposerRowProps) {
  const { editing } = useChatActions();
  const field = useEditFocus();
  const caret = useRef<TextSpan>({ start: p.text.length, end: p.text.length });
  const [emoji, setEmoji] = useState(false);
  const tooLong = p.text.length > textMax(editing);
  const name = contactName(p.thread, p.phone, !p.staff);
  const pick = (e: string) => {
    const next = insertAt(p.text, caret.current, e);
    caret.current = { start: next.caret, end: next.caret };
    p.onText(next.text);
  };
  return {
    tooLong,
    recording: recordingOf(voice.ui),
    note: voice.ui?.note ?? null,
    round: roundOf(p, voice, tooLong),
    send: { onSend: p.onSend, disabled: p.sending || sendOff(p, tooLong) },
    fullTitle: c.fullTitle.replace('{name}', name),
    media: p.staff ? { phone: p.phone, onError: p.onFileError } : undefined,
    text: {
      value: p.text,
      onChangeText: p.onText,
      label: t.crm.inbox.composer.placeholder,
      onBlur: p.onLeave,
      onSelectionChange: (span: TextSpan) => (caret.current = span),
      fieldRef: field,
    },
    emoji: {
      open: emoji,
      show: () => setEmoji(true),
      pick,
      close: () => {
        setEmoji(false);
        field.current?.focus();
      },
    },
  };
}
