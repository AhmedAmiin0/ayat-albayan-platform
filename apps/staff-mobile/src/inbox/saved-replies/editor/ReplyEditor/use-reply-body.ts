import type { SavedReplyPlaceholder } from '@ab/shared';
import { useState } from 'react';
import type { TextInputSelectionChangeEvent } from 'react-native';
import { insertToken } from '@/inbox/saved-replies/editor/PlaceholderChips';

/** The reply text and its cursor: a placeholder pill goes in at the cursor, the cursor after it. */
export function useReplyBody(initial: string) {
  const [body, setBody] = useState(initial);
  const [sel, setSel] = useState({ start: initial.length, end: initial.length });
  return {
    body,
    // The cursor follows the typing; a tap elsewhere moves it (onSelectionChange comes after).
    onChangeText: (next: string) => {
      setBody(next);
      setSel({ start: next.length, end: next.length });
    },
    onSelectionChange: (e: TextInputSelectionChangeEvent) => setSel(e.nativeEvent.selection),
    onInsert: (key: SavedReplyPlaceholder) => {
      const next = insertToken({ text: body, key, selection: sel });
      const at = sel.start + next.length - body.length;
      setBody(next);
      setSel({ start: at, end: at });
    },
  };
}
