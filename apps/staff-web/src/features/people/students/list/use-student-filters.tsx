import { chipIfSet } from '@/components/table-toolbar/fields';
import type { ExtraFilters, FilterChip } from '@/components/table-toolbar/types';
import { t } from '@ab/web-kit';
import { useTeachersFor } from '@/features/people/students/use-teachers-for';
import { selectedStatuses, setFilter, toggleStatus, type StudentsFilters } from './filters';
import { STUDENT_SELECT_LABELS, StudentFilters, studentFilterOptions } from './StudentFilters';

export interface StudentFiltersOptions {
  value: StudentsFilters;
  onChange: (next: StudentsFilters) => void;
  /** Clears these filters and the given column keys in one URL change. */
  onClearAll: (columnKeys: string[]) => void;
  /** Offers the girls who need a woman teacher (R-OPEN-02). */
  hasWoman?: boolean;
}

/** One chip per checked status, one per set select (its option's label), then the girls' one. */
export function studentFilterChips(
  value: StudentsFilters,
  options: ReturnType<typeof studentFilterOptions>,
  onChange: (next: StudentsFilters) => void,
): FilterChip[] {
  const statuses = selectedStatuses(value).map((st) => ({
    id: `status:${st}`,
    label: t.students.status,
    value: t.enums.studentStatus[st],
    onRemove: () => onChange(toggleStatus(value, st)),
  }));
  const selects = (
    Object.keys(STUDENT_SELECT_LABELS) as (keyof typeof STUDENT_SELECT_LABELS)[]
  ).flatMap((key) => {
    const v = value[key];
    if (!v) return [];
    const text = options[key].find((o) => o.value === v)?.label ?? v;
    return [{ id: key, label: STUDENT_SELECT_LABELS[key], value: text, onRemove: () => onChange(setFilter(value, key, '')) }];
  });
  const woman = chipIfSet({
    id: 'woman',
    label: t.genderRule.filterGroup,
    value: value.woman,
    text: t.genderRule.filter,
    onRemove: () => onChange(setFilter(value, 'woman', '')),
  });
  return [...statuses, ...selects, ...woman];
}

/** The students list filters (R-STU-01) as the table toolbar's extra filters. */
export function useStudentFilters({
  value,
  onChange,
  onClearAll,
  hasWoman,
}: StudentFiltersOptions): ExtraFilters {
  const teachers = useTeachersFor();
  const options = studentFilterOptions(teachers.data ?? [], value.tz);
  return {
    fields: <StudentFilters value={value} onChange={onChange} hasWoman={hasWoman} />,
    chips: studentFilterChips(value, options, onChange),
    onClearAll,
  };
}
