import { View } from 'react-native';
import { FilterPills, t } from '@ab/mobile-kit';
import type { ScheduleFiltersProps } from '@/sales/sales/screens/SalesScheduleScreen/SalesScheduleScreen.types';

/** The day, then the teacher and status pills over the academy's day board. */
export function ScheduleFilters(props: ScheduleFiltersProps) {
  return (
    <View style={{ gap: 8 }}>
      {props.period}
      <FilterPills
        accessibilityLabel={t.schedule.teacherFilter}
        items={props.teachers}
        value={props.teacherId}
        onChange={props.onTeacher}
      />
      <FilterPills
        accessibilityLabel={t.sales.academySchedule.status.label}
        items={props.statuses}
        value={props.status}
        onChange={props.onStatus}
      />
    </View>
  );
}
