import type { StaffSearch } from './staff-search.schemas';

export interface StaffPageProps {
  search: StaffSearch;
  onSearch: (next: StaffSearch) => void;
}
