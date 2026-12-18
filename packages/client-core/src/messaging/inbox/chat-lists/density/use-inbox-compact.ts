import { useStore } from 'zustand';
import type { InboxDensityStore } from './inbox-density.types';

/** Whether the list is compact; a row re-renders only when the choice flips. */
export const useInboxCompact = (store: InboxDensityStore): boolean =>
  useStore(store, (s) => s.compact);
