import { useRef, useState } from 'react';
import { insertAt } from '@ab/mobile-kit';
import type { Selection } from '@/inbox/composer/ComposerInput';
import { useEditFocus } from '@/inbox/composer/edit/use-edit-focus';

/** The emoji sheet and the caret it inserts at; closing the sheet gives the box its focus back. */
export function usePillContents(input: { text: string; onText: (text: string) => void }) {
  const { text, onText } = input;
  const [emoji, setEmoji] = useState(false);
  const sel = useRef<Selection>({ start: text.length, end: text.length });
  const box = useEditFocus();
  const pick = (e: string) => {
    const next = insertAt(text, sel.current, e);
    sel.current = { start: next.caret, end: next.caret };
    onText(next.text);
  };
  const close = () => {
    setEmoji(false);
    box.current?.focus();
  };
  const onSelection = (s: Selection) => {
    sel.current = s;
  };
  return { emoji, openEmoji: () => setEmoji(true), pick, close, box, onSelection };
}
