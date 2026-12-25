import type { ReadState } from '@/core/lib/query/read-state';

export interface LeaveRow {
  id: string;
  title: string;
  left: string;
  next: string;
  open: () => void;
}

export interface LeaveListView {
  /** null once `rows` may be shown. */
  state: ReadState | null;
  rows: readonly LeaveRow[];
  refreshing: boolean;
  refresh: () => void;
  back: () => void;
}
