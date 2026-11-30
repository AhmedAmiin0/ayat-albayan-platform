import type { SalesScheduleSearch } from '@/features/sales/sales/schedule/schedule-search';

export interface SalesScheduleProps {
  search: SalesScheduleSearch;
  onSearch: (next: SalesScheduleSearch) => void;
}
