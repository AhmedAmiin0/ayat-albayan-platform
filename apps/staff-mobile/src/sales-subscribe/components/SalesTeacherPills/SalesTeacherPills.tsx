import { View } from 'react-native';
import { t, FilterPills, Section } from '@ab/mobile-kit';
import { Note } from '@/more';
import { SearchField } from '@/core/ui/form/SearchField';
import type { SalesTeacherPillsProps } from './SalesTeacherPills.types';
import { useSalesTeacherPills } from './use-sales-teacher-pills';

/** Starts on the trial's teacher (students.teacher_id); their chat opens after subscribing. */
export function SalesTeacherPills({ hidden, pick }: SalesTeacherPillsProps) {
  const { items, rule, onSearch } = useSalesTeacherPills(pick);
  if (hidden) return null;
  return (
    <Section title={t.salesMoney.teacher}>
      <View style={{ gap: 8 }}>
        {onSearch ? (
          <SearchField compact onSearch={onSearch} label={t.salesMoney.teacherSearch} />
        ) : null}
        <FilterPills
          wrap
          role="radiogroup"
          accessibilityLabel={t.salesMoney.teacher}
          items={items}
          value={pick.teacherId}
          onChange={pick.setTeacher}
        />
        {rule ? <Note>{rule}</Note> : null}
        <Note>{t.salesMoney.teacherHint}</Note>
      </View>
    </Section>
  );
}
