import { useRef, useState } from 'react';
import { useDismiss } from '@ab/web-kit';
import type { ComposerBoxProps, ComposerBoxView } from './ComposerBox.types';
import { withEmoji } from './composer-box.helpers';

type Options = Pick<ComposerBoxProps, 'field' | 'fieldRef' | 'onText' | 'send'>;

/** The emoji grid and the full-screen editor; a send that starts closes the editor. */
export function useComposerBox({ field, fieldRef, onText, send }: Options): ComposerBoxView {
  const tools = useRef<HTMLDivElement>(null);
  const [emoji, setEmoji] = useState(false);
  const [full, setFull] = useState(false);
  if (full && send.busy) setFull(false);
  useDismiss(tools, { open: emoji, onDismiss: () => setEmoji(false) });
  const addEmoji = (picked: string) => {
    const el = fieldRef.current;
    const next = withEmoji(field.value, el, picked);
    onText(next.text);
    requestAnimationFrame(() => el?.setSelectionRange(next.caret, next.caret));
  };
  return {
    tools,
    emoji,
    toggleEmoji: () => setEmoji(!emoji),
    closeEmoji: () => setEmoji(false),
    addEmoji,
    full,
    openFull: () => setFull(true),
    closeFull: () => setFull(false),
  };
}
