import { FormLabel, space, t, WeekdayTimePicker } from '@ab/mobile-kit';
import { View } from 'react-native';
import { DatePickerField } from '@/core/ui/form/date-picker';
import type { CourseDaysStepProps } from './CourseDaysStep.types';
import { useCourseDaysStep } from './use-course-days-step';

/** The first lesson's day from the server's today, then each weekday with its weekly time. */
export function CourseDaysStep(props: CourseDaysStepProps) {
  const v = useCourseDaysStep(props);
  return (
    <View style={{ gap: space[4] }}>
      <FormLabel>{t.courseDays.title}</FormLabel>
      <DatePickerField {...v.start} required />
      <WeekdayTimePicker {...v.picker} />
    </View>
  );
}
