import type { ReactNode } from 'react';
import type { SortDir } from '@/components/data-table/data-table-features';

export interface SortState {
  dir: SortDir | false;
  toggle: () => void;
}

export interface HeadLabelProps {
  /** The column's header text; null for a placeholder header. */
  label: ReactNode;
  /** How the column sorts, or null when it does not. */
  state: SortState | null;
}
