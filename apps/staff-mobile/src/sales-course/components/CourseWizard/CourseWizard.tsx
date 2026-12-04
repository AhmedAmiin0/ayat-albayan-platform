import { ScrollView } from 'react-native';
import { t, BackButton, ScreenHeader } from '@ab/mobile-kit';
import { Note } from '@/more';
import { CourseStarts } from '@/sales-course/components/CourseStarts';
import type { CourseWizardProps } from './CourseWizard.types';
import { useCourseWizard } from './use-course-wizard';

/** A booked course shows its result; until then the current step. */
export function CourseWizard(props: CourseWizardProps) {
  const w = useCourseWizard(props);
  return (
    <>
      <ScreenHeader
        title={t.booking.courseDays}
        subtitle={w.subtitle}
        leading={<BackButton busy={w.book.isPending} onPress={w.back} />}
      />
      <CourseStarts subscription={props.view.subscription} />
      {props.view.hold ? <Note>{t.courseDraft.held}</Note> : null}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 16, paddingBottom: 32 }}>
        <w.Body {...props} wizard={w} />
      </ScrollView>
    </>
  );
}
