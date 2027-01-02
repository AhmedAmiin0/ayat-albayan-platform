import type { Permission } from '@ab/catalog';
import { STAFF_PAPERS_FILTERS, type StaffDepartment, type StaffPapersFilter } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { StaffSearch } from '@/features/people/staff/records/StaffPage/staff-search.schemas';

const L = t.hr.list;
const STATES = t.hr.staff.listStates;
const ALL = { value: '', label: L.filters.all };

type FilterKey = 'state' | 'department' | 'papers';
interface FilterInput {
  search: StaffSearch;
  /** Undefined when this caller cannot read the departments. */
  groups: readonly StaffDepartment[] | undefined;
  can: (key: Permission) => boolean;
}
interface FilterField {
  key: FilterKey;
  label: string;
  value: string | undefined;
  options: { value: string; label: string }[];
}

const stateField = ({ search, can }: FilterInput): FilterField[] => [
  {
    key: 'state',
    label: L.filters.state,
    value: search.state,
    options: [
      { value: '', label: STATES.working },
      ...(can('staff.leave') ? [{ value: 'away', label: STATES.away }] : []),
      { value: 'left', label: STATES.left },
    ],
  },
];

function departmentField({ search, groups }: FilterInput): FilterField[] {
  const value = search.department;
  if (groups === undefined && value === undefined) return [];
  const named = [
    ...(groups ?? []).map(({ id, name }) => ({ value: id, label: name })),
    { value: 'none', label: L.noDepartment },
  ];
  /** A link can name a department whose name this caller cannot read, or cannot read yet. */
  const isNamed = value === undefined || named.some((option) => option.value === value);
  const unnamed = isNamed ? [] : [{ value, label: L.filters.someDepartment }];
  return [
    {
      key: 'department',
      label: L.filters.department,
      value,
      options: [ALL, ...unnamed, ...named],
    },
  ];
}

/** Nothing is asked of who has left, and only their papers can be past their keep time. */
const OF_LEFT: readonly StaffPapersFilter[] = ['past_keep', 'complete'];
const OF_WORKING: readonly StaffPapersFilter[] = [
  'missing',
  'ended',
  'ending',
  'complete',
  'waiting',
];

/** What can match somebody of this list, and the one that is chosen already. */
function papersStates({ state, papers }: StaffSearch): StaffPapersFilter[] {
  const possible = state === 'left' ? OF_LEFT : OF_WORKING;
  return STAFF_PAPERS_FILTERS.filter((value) => possible.includes(value) || value === papers);
}

const papersField = ({ search, can }: FilterInput): FilterField[] =>
  can('staff.papers')
    ? [
        {
          key: 'papers',
          label: L.filters.papers,
          value: search.papers,
          options: [
            ALL,
            ...papersStates(search).map((value) => ({ value, label: L.paperStates[value] })),
          ],
        },
      ]
    : [];

/** The filters this caller may use, each with what it is set to. */
export const filterFields = (input: FilterInput): FilterField[] => [
  ...stateField(input),
  ...departmentField(input),
  ...papersField(input),
];

export const NO_FILTERS = { state: undefined, department: undefined, papers: undefined };
