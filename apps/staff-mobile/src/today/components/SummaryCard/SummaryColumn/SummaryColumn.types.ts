import type { TodayFilter } from '@/today/lib/timeline';

export interface SummaryColumnProps {
  value: TodayFilter;
  count: number;
  label: string;
  active: boolean;
  /** The needs-confirmation column: its dot and its number in the act colour. */
  act: boolean;
  onFilter: (filter: TodayFilter) => void;
}
