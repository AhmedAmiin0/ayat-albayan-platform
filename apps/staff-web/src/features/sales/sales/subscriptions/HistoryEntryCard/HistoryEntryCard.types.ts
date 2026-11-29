import type { SalesHistoryEntry } from '@ab/shared';
import type { ReactNode } from 'react';

/** One subscription: package, status, dates, lessons, status changes and payments. */
export interface HistoryEntryCardProps {
  entry: SalesHistoryEntry;
  current: boolean;
  /** Edits the used-lesson count on the student's current package. */
  action?: ReactNode;
}
