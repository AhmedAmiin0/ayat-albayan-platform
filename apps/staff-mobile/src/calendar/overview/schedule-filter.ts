import { GENDERS, PROGRAMS } from '@ab/catalog';
import { t, type FilterPill } from '@ab/mobile-kit';
import type { FilterChip } from '@/core/ui/filters';
import type { TeacherFilter } from './overview';

export const ALL_TEACHERS: TeacherFilter = { program: 'all', gender: 'all' };

export const programPills = (): FilterPill<TeacherFilter['program']>[] => [
  { value: 'all', label: t.schedule.allPrograms },
  ...PROGRAMS.map((p) => ({ value: p, label: t.enums.program[p] })),
];

export const genderPills = (): FilterPill<TeacherFilter['gender']>[] => [
  { value: 'all', label: t.booking.genderAny },
  ...GENDERS.map((g) => ({ value: g, label: t.teachers.genderLabel[g] })),
];

type Key = keyof TeacherFilter;
const KEYS: readonly Key[] = ['program', 'gender', 'teacher'];
type Names = ReadonlyMap<string, string>;

const WORDS: Record<Key, (filter: TeacherFilter, names: Names) => string> = {
  program: (f) => (f.program === 'all' ? '' : t.enums.program[f.program]),
  gender: (f) => (f.gender === 'all' ? '' : t.teachers.genderLabel[f.gender]),
  teacher: (f, names) => names.get(f.teacher ?? '') ?? '',
};

const CLEAR: Record<Key, (filter: TeacherFilter) => TeacherFilter> = {
  program: (f) => ({ ...f, program: 'all' }),
  gender: (f) => ({ ...f, gender: 'all' }),
  teacher: ({ teacher: _teacher, ...rest }) => rest,
};

const isOn = (filter: TeacherFilter) => (key: Key) =>
  filter[key] !== undefined && filter[key] !== 'all';

/** The sheet's teacher pills: every teacher (''), then each by name. */
export const teacherPills = (
  teachers: readonly { id: string; name: string }[],
): FilterPill<string>[] => [
  { value: '', label: t.schedule.allTeachers },
  ...teachers.map((tc) => ({ value: tc.id, label: tc.name })),
];

/** How many filters narrow the teachers now: the filter button's badge. */
export const filterCount = (filter: TeacherFilter): number => KEYS.filter(isOn(filter)).length;

/** One ✕ chip per filter that narrows the teachers; its clear puts that one back to «all». */
export const filterChips = (
  filter: TeacherFilter,
  onFilter: (next: TeacherFilter) => void,
  names: Names = new Map(),
): FilterChip[] =>
  KEYS.filter(isOn(filter)).map((key) => ({
    key,
    label: WORDS[key](filter, names),
    onClear: () => onFilter(CLEAR[key](filter)),
  }));

/** The teacher pill picked: one teacher, or '' for every teacher. */
export const withTeacher = (filter: TeacherFilter, id: string): TeacherFilter =>
  id === '' ? CLEAR.teacher(filter) : { ...filter, teacher: id };
