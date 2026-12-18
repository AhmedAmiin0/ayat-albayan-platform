import type { Mutate, StoreApi } from 'zustand/vanilla';

export interface InboxDensity {
  /** The compact list: 56pt rows with no meta line. */
  compact: boolean;
  setCompact: (compact: boolean) => void;
}

/** The density store with its saved-state controls (rehydrate after a cold start). */
export type InboxDensityStore = Mutate<
  StoreApi<InboxDensity>,
  [['zustand/persist', Pick<InboxDensity, 'compact'>]]
>;
