import type { FocusEvent } from 'react';

/** Opened to go on writing: the caret starts after the last character, not before the first. */
export function caretToEnd(e: FocusEvent<HTMLTextAreaElement>): void {
  const end = e.currentTarget.value.length;
  e.currentTarget.setSelectionRange(end, end);
}
