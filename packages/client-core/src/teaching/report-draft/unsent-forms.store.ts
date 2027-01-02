import { createStore } from 'zustand/vanilla';
import type { UnsentForms } from './unsent-forms.types';

/** The open report forms that hold words the server does not have. */
export const unsentForms = createStore<UnsentForms>()((set) => ({
  ids: new Set(),
  mark: (id) => set(({ ids }) => ({ ids: new Set([...ids, id]) })),
  clear: (id) => set(({ ids }) => ({ ids: new Set([...ids].filter((other) => other !== id)) })),
}));

export const hasUnsentForms = (): boolean => unsentForms.getState().ids.size > 0;
