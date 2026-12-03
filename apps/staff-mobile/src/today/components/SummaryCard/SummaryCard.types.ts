import type { TodayFilter } from '@/today/lib/timeline';

export interface SummaryCardProps {
  counts: Record<TodayFilter, number>;
  filter: TodayFilter;
  onFilter: (filter: TodayFilter) => void;
}
