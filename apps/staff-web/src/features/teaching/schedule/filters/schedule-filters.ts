import type { LessonStatus } from '@ab/catalog';
import type { OverviewTeacher } from '@ab/schedule';
import { chipIfSet } from '@/components/table-toolbar/fields';
import type { FilterChip } from '@/components/table-toolbar/types';
import { t } from '@ab/web-kit';
import type { ScheduleSearch } from './search';
import { pickedLabel } from './TeacherPicker';

export interface ScheduleChipsOptions {
  search: ScheduleSearch;
  /** Every teacher of the overview, for the picked teachers' chip. */
  teachers: readonly OverviewTeacher[];
  onSearch: (patch: Partial<ScheduleSearch>) => void;
  /** Scheduled wording when no confirmation is required. */
  statusLabel?: (status: LessonStatus) => string;
}

/** Week and day navigation is not a filter. */
export const CLEAR_SCHEDULE_FILTERS: Partial<ScheduleSearch> = {
  teachers: undefined,
  program: undefined,
  gender: undefined,
  status: undefined,
  closed: undefined,
};

type ChipOf = (options: ScheduleChipsOptions) => FilterChip[];

const defaultStatusLabel = (s: LessonStatus) => t.enums.lessonStatus[s];

const teachersChip: ChipOf = ({ search, teachers, onSearch }) => {
  const picked = search.teachers ?? [];
  return chipIfSet({
    id: 'teachers',
    label: t.schedule.teacherFilter,
    value: picked.length > 0 ? 'picked' : undefined,
    text: pickedLabel(teachers, picked),
    onRemove: () => onSearch({ teachers: undefined }),
  });
};

const programChip: ChipOf = ({ search, onSearch }) =>
  chipIfSet({
    id: 'program',
    label: t.schedule.programFilter,
    value: search.program,
    text: search.program && t.enums.program[search.program],
    onRemove: () => onSearch({ program: undefined }),
  });

const genderChip: ChipOf = ({ search, onSearch }) =>
  chipIfSet({
    id: 'gender',
    label: t.teachers.gender,
    value: search.gender,
    text: search.gender && t.teachers.genderLabel[search.gender],
    onRemove: () => onSearch({ gender: undefined }),
  });

const statusChip: ChipOf = ({ search, onSearch, statusLabel = defaultStatusLabel }) =>
  chipIfSet({
    id: 'status',
    label: t.schedule.statusFilter,
    value: search.status,
    text: search.status && statusLabel(search.status),
    onRemove: () => onSearch({ status: undefined }),
  });

const closedChip: ChipOf = ({ search, onSearch }) =>
  chipIfSet({
    id: 'closed',
    label: t.schedule.showClosed,
    value: search.closed ? 'closed' : undefined,
    text: t.common.yes,
    onRemove: () => onSearch({ closed: undefined }),
  });

const CHIPS: readonly ChipOf[] = [teachersChip, programChip, genderChip, statusChip, closedChip];

export function scheduleChips(options: ScheduleChipsOptions): FilterChip[] {
  return CHIPS.flatMap((chip) => chip(options));
}
