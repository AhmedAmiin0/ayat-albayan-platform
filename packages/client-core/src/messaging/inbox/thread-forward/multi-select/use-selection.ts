import { useStore } from 'zustand';
import type { MessageSelection, MessageSelectionStore } from './message-selection.types';

/** One slice of a selection store: a screen re-renders only when that slice changes. */
export const useSelection = <T>(
  store: MessageSelectionStore,
  pick: (state: MessageSelection) => T,
): T => useStore(store, pick);
