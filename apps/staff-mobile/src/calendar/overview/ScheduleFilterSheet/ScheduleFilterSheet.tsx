import { View } from 'react-native';
import { Button, FilterPills, Sheet, space, t } from '@ab/mobile-kit';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import {
  ALL_TEACHERS,
  genderPills,
  programPills,
  teacherPills,
  withTeacher,
} from '@/calendar/overview/schedule-filter';
import type { ScheduleFilterSheetProps } from './ScheduleFilterSheet.types';

/** The teacher filters, out of the list header so the day's lessons start near the top. */
export function ScheduleFilterSheet(props: ScheduleFilterSheetProps) {
  const { open, filter, onFilter, onClose } = props;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      testID="schedule-filter-sheet"
      label={t.schedule.filters}
      title={t.schedule.filters}
    >
      <View style={{ gap: space[2] }}>
        <SectionLabel>{t.schedule.programFilter}</SectionLabel>
        <FilterPills
          role="radiogroup"
          wrap
          accessibilityLabel={t.schedule.programFilter}
          items={programPills()}
          value={filter.program}
          onChange={(program) => onFilter({ ...filter, program })}
        />
        <SectionLabel>{t.teachers.gender}</SectionLabel>
        <FilterPills
          role="radiogroup"
          wrap
          accessibilityLabel={t.teachers.gender}
          items={genderPills()}
          value={filter.gender}
          onChange={(gender) => onFilter({ ...filter, gender })}
        />
        <SectionLabel>{t.schedule.teacherFilter}</SectionLabel>
        <FilterPills
          role="radiogroup"
          wrap
          accessibilityLabel={t.schedule.teacherFilter}
          items={teacherPills(props.teachers)}
          value={filter.teacher ?? ''}
          onChange={(id) => onFilter(withTeacher(filter, id))}
        />
        <Button
          variant="ghost"
          label={t.mobile.filters.clear}
          onPress={() => onFilter(ALL_TEACHERS)}
        />
      </View>
    </Sheet>
  );
}
