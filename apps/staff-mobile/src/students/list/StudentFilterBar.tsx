import { STUDENT_STATUSES, type StudentStatus } from '@ab/catalog';
import type { GirlsAnswer } from '@ab/client-core';
import { studentStatusStyle } from '@ab/money';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { t, FilterPills } from '@ab/mobile-kit';
import { FilterChips } from '@/core/ui/filters';
import { PillButton } from '@/core/ui/primitives/PillButton';
import { StudentFilterGroups } from './StudentFilterGroups';
import { activeCount, countOf, NO_FILTERS, totalOf, type StudentFilters } from './student-filters';
import { useStatusCounts, useTeacherOptions } from './use-student-list-data';

const L = t.mobileStudentFile.list;

interface StudentFilterBarProps {
  value: StudentFilters;
  onChange: (next: StudentFilters) => void;
  /** A search is set: the counts know the filters only, so the pills show none. */
  searching?: boolean;
  /** A page's number of girls with a man: a number only while their filter is in use. */
  girls: GirlsAnswer;
}

/** Without `counts` the kinds stand alone, with no number that would not match the list. */
function statusPills(counts: unknown) {
  const total = totalOf(counts);
  return [
    { value: '', label: L.statusAll, ...(total === undefined ? {} : { count: total }) },
    ...STUDENT_STATUSES.map((s: StudentStatus) => ({
      value: s,
      label: t.enums.studentStatus[s],
      ...studentStatusStyle[s],
      ...(countOf(counts, s) === undefined ? {} : { count: countOf(counts, s) }),
    })),
  ];
}

/** The girls' filter stands as a chip on its own line: it changes what the rows say. */
const womanChips = ({ value, onChange }: StudentFilterBarProps) => [
  {
    key: 'woman',
    label: t.genderRule.filter,
    onClear: () => onChange({ ...value, woman: '' }),
  },
];

/** One filter row before the status pills, so the first student shows early. */
export function StudentFilterBar(props: StudentFilterBarProps) {
  const { value, onChange, searching = false, girls } = props;
  const [open, setOpen] = useState(false);
  const status = useStatusCounts(value);
  const isWomanOn = value.woman !== '';
  const counts = searching || isWomanOn ? { data: undefined } : status;
  const teachers = useTeacherOptions(open);
  const n = activeCount(value);
  const kinds = (
    <FilterPills
      items={statusPills(counts.data)}
      value={value.status}
      onChange={(status) => onChange({ ...value, status })}
      accessibilityLabel={L.statusLabel}
    />
  );
  return (
    <View style={{ gap: 8 }}>
      <View
        testID="student-filter-buttons"
        style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}
      >
        <PillButton
          label={open ? L.filtersHide : n > 0 ? L.active.replace('{n}', String(n)) : L.filtersShow}
          onPress={() => setOpen((v) => !v)}
        />
        {n > 0 || value.sort !== 'newest' ? <PillButton label={L.clear} onPress={() => onChange(NO_FILTERS)} /> : null}
        <View style={{ flex: 1 }}>{kinds}</View>
      </View>
      {isWomanOn ? <FilterChips chips={womanChips(props)} /> : null}
      {open ? (
        <ScrollView style={{ maxHeight: 280, flexGrow: 0 }} accessibilityLabel={L.filtersPanel}>
          <StudentFilterGroups
            value={value}
            teachers={teachers.data ?? []}
            onChange={onChange}
            withWoman={isWomanOn || typeof girls?.girls_with_man === 'number'}
          />
        </ScrollView>
      ) : null}
    </View>
  );
}
