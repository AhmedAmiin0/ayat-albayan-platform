import { useStore } from 'zustand';
import type { CrmInboxScope, CrmInboxScopeStore } from './crm-inbox-scope.types';

/** One slice of the scope store: a screen re-renders only when that slice changes. */
export const useCrmScope = <T>(store: CrmInboxScopeStore, pick: (state: CrmInboxScope) => T): T =>
  useStore(store, pick);
