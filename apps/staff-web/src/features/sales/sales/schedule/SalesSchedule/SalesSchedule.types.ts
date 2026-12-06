import type { SalesScheduleSearch } from '@/features/sales/sales/schedule/schedule-search.schemas';

export interface SalesScheduleProps {
  search: SalesScheduleSearch;
  onSearch: (next: SalesScheduleSearch) => void;
}
