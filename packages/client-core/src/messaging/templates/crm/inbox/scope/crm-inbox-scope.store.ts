import { createStore } from 'zustand/vanilla';
import type { CrmInboxScope, CrmInboxScopeStore } from './crm-inbox-scope.types';

type Data = Pick<CrmInboxScope, 'preview' | 'opened'>;

const EMPTY: Data = { preview: undefined, opened: {} };

/**
 * What the gated list and the chat screens share (docs/77-crm-inbox-plan Task 7): the preview
 * picked on the list, and the conversation of each chat opened from it.
 */
export function createCrmInboxScope(): CrmInboxScopeStore {
  return createStore<CrmInboxScope>()((set) => ({
    ...EMPTY,
    setPreview: (preview) => set({ preview }),
    open: ({ thread, id, serverNow }) =>
      set((now) => ({ opened: { ...now.opened, [thread]: { id, serverNow } } })),
    clear: () => set(EMPTY),
  }));
}
