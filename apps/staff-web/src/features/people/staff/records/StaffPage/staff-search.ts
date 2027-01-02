import type { Permission } from '@ab/catalog';
import type { StaffListQuery } from '@ab/shared';
import { parseStaffSearch, type StaffSearch } from './staff-search.schemas';
import type { FilterPatch } from './StaffPage.types';

type Can = (key: Permission) => boolean;

/**
 * The search without the filters this caller has no right to: the server refuses the whole list
 * for one of them, and a link from somebody with more rights must still open.
 */
export const usableSearch = (search: StaffSearch, can: Can): StaffSearch => ({
  ...search,
  papers: can('staff.papers') ? search.papers : undefined,
  state: search.state === 'away' && !can('staff.leave') ? undefined : search.state,
});

/** One page: the filters and the last cursor walked to. */
export const queryOf = ({ after, ...filters }: StaffSearch): StaffListQuery => ({
  ...filters,
  cursor: after?.at(-1),
});

/** Who works now is what the list shows by itself, so it is no filter. */
const UNSET: unknown[] = [undefined, '', 'working'];
const isSet = (value: unknown): boolean => !UNSET.includes(value);

/** Another filter starts at the first page; only what is set stays in the URL. */
export const withFilters = (search: StaffSearch, patch: FilterPatch): StaffSearch =>
  parseStaffSearch(
    Object.fromEntries(
      Object.entries({ ...search, ...patch, after: undefined }).filter(([, value]) => isSet(value)),
    ),
  );

export const isFiltered = ({ after: _, ...filters }: StaffSearch): boolean =>
  Object.values(filters).some(isSet);
