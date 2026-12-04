import { Modal, ScrollView } from 'react-native';
import { t, Screen, ScreenHeader, Button } from '@ab/mobile-kit';
import { BookingModeProvider } from '@/booking';
import { CourseChangeFlow } from '@/sales-course';
import type { CourseMoveSheetProps } from './CourseMoveSheet.types';
import { MoveStep } from './MoveStep';
import { useCourseMoveSheet } from './use-course-move-sheet';

/** The admin may override a clash with a reason, sales never. */
export function CourseMoveSheet(props: CourseMoveSheetProps) {
  const { admin, view, title, setTeacher, target, flow, leave } = useCourseMoveSheet(props);
  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={props.onClose}
    >
      <Screen sheet>
        <BookingModeProvider value={admin ? 'admin' : 'sales'}>
          {flow ? (
            <CourseChangeFlow
              student={flow.student}
              course={flow.course}
              target={target}
              onLeave={leave}
              onDone={props.onDone}
            />
          ) : (
            <>
              <ScreenHeader
                size="h2"
                title={title}
                trailing={<Button variant="ghost" label={t.common.close} onPress={props.onClose} />}
              />
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ gap: 16, paddingBottom: 32 }}
              >
                <MoveStep view={view} studentId={props.sub.studentId} onPick={setTeacher} />
              </ScrollView>
            </>
          )}
        </BookingModeProvider>
      </Screen>
    </Modal>
  );
}
