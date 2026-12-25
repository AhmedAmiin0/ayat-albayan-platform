import type { StaffPage } from '@ab/shared';
import type { FilterPatch } from '@/features/people/staff/records/StaffPage/StaffPage.types';
import type { StaffSearch } from '@/features/people/staff/records/StaffPage/staff-search.schemas';

export interface QuickFiltersProps {
  search: StaffSearch;
  counts: StaffPage['counts'];
  onFilter: (patch: FilterPatch) => void;
}
