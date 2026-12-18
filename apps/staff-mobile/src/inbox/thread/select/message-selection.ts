import { createMessageSelection, useSelection } from '@ab/client-core';
import { useEffect } from 'react';

/** One chat screen at a time: the selection of the chat on screen. */
export const messageSelection = createMessageSelection();

export const useSelecting = (): boolean => useSelection(messageSelection, (s) => s.phone !== null);

export const useSelectedIds = (): readonly string[] => useSelection(messageSelection, (s) => s.ids);

export const useIsPicked = (id: string): boolean =>
  useSelection(messageSelection, (s) => s.ids.includes(id));

/** A chat starts with nothing picked and leaving it drops its picks. */
export function useSelectionScope(phone: string): void {
  useEffect(() => {
    messageSelection.getState().clear();
    return () => messageSelection.getState().clear();
  }, [phone]);
}
