import { NO_TEACHER, STUDENT_PACKAGE_FILTERS, STUDENT_WOMAN_FILTERS } from '@ab/shared';
import { PROGRAMS } from '@ab/catalog';
import { teacherName } from '@ab/schedule';
import { tzChoices, tzOptionLabel } from '@ab/time';
import { View } from 'react-native';
import { t, FilterPills, locale } from '@ab/mobile-kit';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import { SORT_CHOICES, type FilterKey, type StudentFilters } from './student-filters';
import type { TeacherOption } from '@ab/shared';

const S = t.students;
const L = t.mobileStudentFile.list;
const cities: Record<string, string | undefined> = t.tz;
type Pill = { value: string; label: string };

/** The all option comes first with value '' meaning no filter. */
function filterOptions(teachers: TeacherOption[], tz: string): Record<Exclude<FilterKey, 'status'>, Pill[]> {
  return {
    woman: [{ value: '', label: t.studentLists.all }, ...STUDENT_WOMAN_FILTERS.map((w) => ({ value: w, label: t.genderRule.filter }))],
    teacher: [{ value: '', label: S.teacherAll }, { value: NO_TEACHER, label: S.teacherNone }, ...teachers.map((x) => ({ value: x.id, label: teacherName(x, locale) }))],
    program: [{ value: '', label: S.programAll }, ...PROGRAMS.map((p) => ({ value: p, label: t.enums.program[p] }))],
    package: [{ value: '', label: S.packageAll }, ...STUDENT_PACKAGE_FILTERS.map((p) => ({ value: p, label: S.packageFilter[p] }))],
    weekly: [{ value: '', label: S.weeklyAll }, { value: 'yes', label: S.weeklyYes }, { value: 'no', label: S.weeklyNo }],
    tz: [{ value: '', label: S.tzAll }, ...tzChoices(tz).map((id) => ({ value: id, label: tzOptionLabel(id, cities[id]) }))],
  };
}

const LABELS: Record<Exclude<FilterKey, 'status'>, string> = {
  woman: t.genderRule.filterGroup,
  teacher: S.teacher,
  program: S.program,
  package: S.package,
  weekly: S.weeklyFilter,
  tz: S.tz,
};

interface StudentFilterGroupsProps {
  value: StudentFilters;
  teachers: TeacherOption[];
  onChange: (next: StudentFilters) => void;
  /** The girls' filter is offered only while the academy uses it. */
  withWoman: boolean;
}

/** The panel's groups: sort, then the girls, teacher, program, package, weekly and time zone. */
export function StudentFilterGroups(props: StudentFilterGroupsProps) {
  const { value, teachers, onChange, withWoman } = props;
  const options = filterOptions(teachers, value.tz);
  const keys = (Object.keys(LABELS) as (keyof typeof LABELS)[]).filter(
    (key) => key !== 'woman' || withWoman,
  );
  const sorts = SORT_CHOICES.map((s) => ({ value: s, label: L.sort[s] }));
  return (
    <View style={{ gap: 10 }}>
      <View style={{ gap: 4 }}>
        <SectionLabel>{L.sortLabel}</SectionLabel>
        <FilterPills
          wrap
          items={sorts}
          value={value.sort}
          onChange={(sort) => onChange({ ...value, sort })}
          accessibilityLabel={L.sortLabel}
        />
      </View>
      {keys.map((key) => (
        <View key={key} style={{ gap: 4 }}>
          <SectionLabel>{LABELS[key]}</SectionLabel>
          <FilterPills
            wrap
            items={options[key]}
            value={value[key]}
            onChange={(v) => onChange({ ...value, [key]: v })}
            accessibilityLabel={LABELS[key]}
          />
        </View>
      ))}
    </View>
  );
}
