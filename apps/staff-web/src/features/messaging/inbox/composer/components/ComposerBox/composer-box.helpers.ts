import { insertAt } from '@ab/client-core';

// Today's colours: the message box's border, raised paper and focus ring, now around both rows.
export const BOX_CLASS =
  'grid rounded-xl border border-input bg-popover focus-within:border-ring ' +
  'focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring';

// The field itself never scrolls (docs/77 Task 9): its row does, at every width, so a long reply
// leaves the chat log room and the tools row (with its popovers) stays outside the scroller.
export const FIELD_AREA_CLASS = 'max-h-64 overflow-y-auto ab-quiet-scroll';

/** The emoji in place of the box's selection (its caret; the end when it has none yet). */
export function withEmoji(text: string, el: HTMLTextAreaElement | null, emoji: string) {
  const end = text.length;
  const at = { start: el?.selectionStart ?? end, end: el?.selectionEnd ?? end };
  return insertAt(text, at, emoji);
}
