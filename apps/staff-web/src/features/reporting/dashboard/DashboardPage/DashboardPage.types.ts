import type { DashboardSearch } from '@/features/reporting/dashboard/search';

export interface DashboardPageProps {
  search: DashboardSearch;
  onSearch: (next: DashboardSearch) => void;
}
