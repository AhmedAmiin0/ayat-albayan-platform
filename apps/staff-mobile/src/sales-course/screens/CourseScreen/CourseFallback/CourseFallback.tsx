import { ScrollView } from 'react-native';
import { t, Button, BackButton, ScreenHeader } from '@ab/mobile-kit';
import { CurrentCourse } from '@/sales-course/change/CurrentCourse';
import { CourseStatus } from '@/sales-course/screens/CourseScreen/CourseStatus';
import type { CourseFallbackProps } from './CourseFallback.types';

/** The header, the reason no wizard shows, and the change and transfer actions it still offers. */
export function CourseFallback(props: CourseFallbackProps) {
  const { view, course, refusal, missing, change, transfer, leave } = props;
  const subtitle = view ? { subtitle: `${view.student.name} · ${view.student.code}` } : {};
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 16, paddingBottom: 32 }}>
      <ScreenHeader
        title={t.booking.courseDays}
        {...subtitle}
        leading={<BackButton onPress={leave} />}
      />
      <CourseStatus course={course} block={refusal} missing={missing} />
      {change ? (
        <CurrentCourse course={change.course} onChange={change.open} secondary={!!transfer} />
      ) : null}
      {transfer ? <Button label={t.salesMoney.stepTransfer} onPress={transfer} /> : null}
    </ScrollView>
  );
}
