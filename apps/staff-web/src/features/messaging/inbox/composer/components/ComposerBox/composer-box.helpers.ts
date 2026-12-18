import { insertAt } from '@ab/client-core';

// Today's colours: the message box's border, raised paper and focus ring, now around both rows.
export const BOX_CLASS =
  'grid rounded-xl border border-input bg-popover focus-within:border-ring ' +
  'focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring';

export const SEND_CLASS =
  'ms-auto rounded-full bg-primary text-primary-foreground hover:bg-primary-hover ' +
  'hover:text-primary-foreground';

/** The emoji in place of the box's selection (its caret; the end when it has none yet). */
export function withEmoji(text: string, el: HTMLTextAreaElement | null, emoji: string) {
  const end = text.length;
  const at = { start: el?.selectionStart ?? end, end: el?.selectionEnd ?? end };
  return insertAt(text, at, emoji);
}
