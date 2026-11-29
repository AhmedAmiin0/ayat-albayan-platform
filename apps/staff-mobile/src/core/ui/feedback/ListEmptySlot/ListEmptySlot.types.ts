import type { ReactNode } from 'react';

export interface ListEmptySlotProps {
  /** The query has data, even an empty list. */
  loaded: boolean;
  /** The query failed; shown only while nothing is cached. */
  failed: boolean;
  empty: ReactNode;
  error: ReactNode;
}
