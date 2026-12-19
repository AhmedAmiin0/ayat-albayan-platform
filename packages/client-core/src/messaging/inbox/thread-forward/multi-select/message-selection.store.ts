import { createStore } from 'zustand/vanilla';
import type { MessageSelection, MessageSelectionStore } from './message-selection.types';

type Picks = Pick<MessageSelection, 'phone' | 'ids'>;

const NONE: Picks = { phone: null, ids: [] };

/** A tap adds or removes one; removing the last ends the selection; no chat, no change. */
function toggled(now: Picks, id: string): Picks {
  if (now.phone === null) return now;
  const ids = now.ids.includes(id) ? now.ids.filter((x) => x !== id) : [...now.ids, id];
  return ids.length === 0 ? NONE : { phone: now.phone, ids };
}

/** «Select several messages» in one chat (docs/77 §6): copy or forward them together. */
export function createMessageSelection(): MessageSelectionStore {
  return createStore<MessageSelection>()((set) => ({
    ...NONE,
    begin: (phone, id) => set({ phone, ids: [id] }),
    toggle: (id) => set((now) => toggled(now, id)),
    clear: () => set(NONE),
  }));
}
