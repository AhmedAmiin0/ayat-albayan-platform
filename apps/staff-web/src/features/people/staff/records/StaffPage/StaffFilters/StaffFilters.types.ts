import type { StaffPage } from '@ab/shared';
import type { FilterPatch } from '@/features/people/staff/records/StaffPage/StaffPage.types';
import type { StaffSearch } from '@/features/people/staff/records/StaffPage/staff-search.schemas';

export interface StaffFiltersProps {
  search: StaffSearch;
  /** Of everybody who works, whatever the filters; absent until the first page is here. */
  counts: StaffPage['counts'] | undefined;
  onFilter: (patch: FilterPatch) => void;
}
