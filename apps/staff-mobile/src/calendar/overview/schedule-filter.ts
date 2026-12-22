import { GENDERS, PROGRAMS } from '@ab/catalog';
import { t, type FilterPill } from '@ab/mobile-kit';
import type { FilterChip } from '@/core/ui/filters';
import type { ScheduleView, TeacherFilter } from './overview';

export const ALL_TEACHERS: TeacherFilter = { program: 'all', gender: 'all' };

export const viewPills = (): FilterPill<ScheduleView>[] => [
  { value: 'day', label: t.schedule.viewDay },
  { value: 'week', label: t.schedule.viewWeek },
];

export const programPills = (): FilterPill<TeacherFilter['program']>[] => [
  { value: 'all', label: t.schedule.allPrograms },
  ...PROGRAMS.map((p) => ({ value: p, label: t.enums.program[p] })),
];

export const genderPills = (): FilterPill<TeacherFilter['gender']>[] => [
  { value: 'all', label: t.booking.genderAny },
  ...GENDERS.map((g) => ({ value: g, label: t.teachers.genderLabel[g] })),
];

type Key = keyof TeacherFilter;
const KEYS: readonly Key[] = ['program', 'gender'];

const WORDS: Record<Key, (filter: TeacherFilter) => string> = {
  program: (f) => (f.program === 'all' ? '' : t.enums.program[f.program]),
  gender: (f) => (f.gender === 'all' ? '' : t.teachers.genderLabel[f.gender]),
};

const isOn = (filter: TeacherFilter) => (key: Key) => filter[key] !== 'all';

/** How many filters narrow the teachers now: the filter button's badge. */
export const filterCount = (filter: TeacherFilter): number => KEYS.filter(isOn(filter)).length;

/** One ✕ chip per filter that narrows the teachers; its clear puts that one back to «all». */
export const filterChips = (
  filter: TeacherFilter,
  onFilter: (next: TeacherFilter) => void,
): FilterChip[] =>
  KEYS.filter(isOn(filter)).map((key) => ({
    key,
    label: WORDS[key](filter),
    onClear: () => onFilter({ ...filter, [key]: 'all' }),
  }));
