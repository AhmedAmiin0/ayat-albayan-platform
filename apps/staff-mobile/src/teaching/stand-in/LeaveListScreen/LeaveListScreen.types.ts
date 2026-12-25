import type { ReadState } from '@/core/lib/query/read-state';
import type { RefreshPageProps } from '@/core/ui/layout/RefreshPage';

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
  pull: Pick<RefreshPageProps, 'refreshing' | 'onRefresh'>;
  retry: () => void;
  back: () => void;
}
