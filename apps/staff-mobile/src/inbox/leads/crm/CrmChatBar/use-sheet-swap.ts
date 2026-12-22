import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import type { CrmSheet } from './CrmChatBar.types';

/** iOS presents one sheet at a time: the next one opens once the actions sheet has slid away. */
const AFTER_SHEET_MS = Platform.OS === 'ios' ? 350 : 0;

/** Swaps the open sheet for another; a bar left within the wait opens nothing. */
export function useSheetSwap(setSheet: (sheet: CrmSheet | null) => void) {
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (pending.current) clearTimeout(pending.current);
    },
    [],
  );
  return (next: CrmSheet) => {
    setSheet(null);
    pending.current = setTimeout(() => setSheet(next), AFTER_SHEET_MS);
  };
}
