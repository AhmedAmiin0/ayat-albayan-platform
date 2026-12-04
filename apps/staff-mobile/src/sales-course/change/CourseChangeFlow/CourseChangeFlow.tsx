import { ScrollView } from 'react-native';
import { t, BackButton, ScreenHeader } from '@ab/mobile-kit';
import { CourseChangeBody } from './CourseChangeBody';
import type { CourseChangeFlowProps } from './CourseChangeFlow.types';
import { useCourseChangeFlow } from './use-course-change-flow';

/** No paging, so a pending change's old days before startsOn cannot be picked; rule 8 id. */
export function CourseChangeFlow(props: CourseChangeFlowProps) {
  const flow = useCourseChangeFlow(props);
  return (
    <>
      <ScreenHeader
        title={props.target?.title ?? t.booking.courseChange.changeDays}
        subtitle={`${props.student.name} · ${props.student.code}`}
        leading={<BackButton busy={flow.change.isPending} onPress={flow.back} />}
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 16, paddingBottom: 32 }}>
        <CourseChangeBody {...props} flow={flow} />
      </ScrollView>
    </>
  );
}
