import type { historyLines } from '@/sales/sales/lib/sales-text';

export interface HistoryEventsProps {
  lines: ReturnType<typeof historyLines>;
}
