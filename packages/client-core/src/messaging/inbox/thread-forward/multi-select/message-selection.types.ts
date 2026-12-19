import type { StoreApi } from 'zustand/vanilla';

export interface MessageSelection {
  /** The chat being selected in; null when no selection is under way. */
  phone: string | null;
  /** The picked message ids, in the order they were picked. */
  ids: readonly string[];
  begin: (phone: string, id: string) => void;
  toggle: (id: string) => void;
  clear: () => void;
}

export type MessageSelectionStore = StoreApi<MessageSelection>;
