import { STUDENT_PACKAGE_FILTERS, NO_TEACHER } from '@ab/shared';
import { PROGRAMS } from '@ab/catalog';
import { tzChoices, tzOptionLabel } from '@ab/time';
import type { FilterOption } from '@/components/data-table/data-table-features';
import { SelectFilterField } from '@/components/table-toolbar/fields';
import { tzCity, t, teacherLabel } from '@ab/web-kit';
import { useTeachersFor } from '@/features/people/students/use-teachers-for';
import { selectedStatuses, setFilter, toggleStatus, type StudentsFilters } from './filters';
import { WomanFilterField } from './girls/WomanFilterField';
import { StatusChips } from './StatusChips';

export interface StudentFiltersProps {
  value: StudentsFilters;
  onChange: (next: StudentsFilters) => void;
  /** Offers the girls who need a woman teacher (R-OPEN-02). */
  hasWoman?: boolean;
}

const s = t.students;
type SelectKey = Exclude<keyof StudentsFilters, 'status' | 'woman'>;

/** Value '' means no filter. */
export function studentFilterOptions(teachers: { id: string; display_name_ar: string; display_name_en?: string | null }[], tz = ''): Record<SelectKey, FilterOption[]> {
  return {
    teacher: [
      { value: '', label: s.teacherAll },
      { value: NO_TEACHER, label: s.teacherNone },
      ...teachers.map((x) => ({ value: x.id, label: teacherLabel(x) })),
    ],
    program: [{ value: '', label: s.programAll }, ...PROGRAMS.map((p) => ({ value: p, label: t.enums.program[p] }))],
    package: [{ value: '', label: s.packageAll }, ...STUDENT_PACKAGE_FILTERS.map((p) => ({ value: p, label: s.packageFilter[p] }))],
    weekly: [
      { value: '', label: s.weeklyAll },
      { value: 'yes', label: s.weeklyYes },
      { value: 'no', label: s.weeklyNo },
    ],
    tz: [{ value: '', label: s.tzAll }, ...tzChoices(tz).map((id) => ({ value: id, label: tzOptionLabel(id, tzCity(id)) }))],
  };
}

export const STUDENT_SELECT_LABELS: Record<SelectKey, string> = {
  teacher: s.teacher,
  program: s.program,
  package: s.package,
  weekly: s.weeklyFilter,
  tz: s.tz,
};

/** R-STU-01. */
export function StudentFilters({ value, onChange, hasWoman = false }: StudentFiltersProps) {
  const teachers = useTeachersFor();
  const options = studentFilterOptions(teachers.data ?? [], value.tz);
  const keys = Object.keys(STUDENT_SELECT_LABELS) as SelectKey[];
  return (
    <>
      <div className="grid gap-1.5">
        <span aria-hidden="true" className="text-xs font-semibold text-ink-2">
          {s.status}
        </span>
        <StatusChips
          value={selectedStatuses(value)}
          onToggle={(st) => onChange(toggleStatus(value, st))}
        />
      </div>
      {keys.map((key) => (
        <SelectFilterField
          key={key}
          label={STUDENT_SELECT_LABELS[key]}
          value={value[key]}
          options={options[key]}
          onChange={(v) => onChange(setFilter(value, key, v))}
        />
      ))}
      {hasWoman && <WomanFilterField value={value} onChange={onChange} />}
    </>
  );
}
