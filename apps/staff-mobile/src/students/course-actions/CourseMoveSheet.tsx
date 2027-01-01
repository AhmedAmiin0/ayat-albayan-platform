import type { CourseMoveKind, CourseMoveRef, ListedStudent } from '@ab/client-core';
import { useState, type ReactNode } from 'react';
import { Modal, ScrollView } from 'react-native';
import { useIsAdmin, t, Screen, ScreenHeader, Button } from '@ab/mobile-kit';
import { BookingModeProvider } from '@/booking';
import { CourseChangeFlow } from '@/sales-course';
import { useMoveView } from './course-actions-api';
import { teacherChangeCalls, timesChangeCalls } from './move-calls';
import { MoveFailed } from './MoveFailed';
import { SheetLines } from './SheetLines';
import { StudentLine } from './StudentLine';
import { TeacherStep, type TeacherPick } from './TeacherStep';

interface CourseMoveSheetProps {
  /** Without a `subscriptionId`: the student's current package. */
  sub: CourseMoveRef;
  kind: CourseMoveKind;
  /** Opened from a list: whose teacher it is, and the way to the file. */
  listed?: ListedStudent | undefined;
  onClose: () => void;
  /** Saved: the sheet closes and the file says so. */
  onDone: () => void;
}

/** The admin may override a clash with a reason, sales never. */
export function CourseMoveSheet({ sub, kind, listed, onClose, onDone }: CourseMoveSheetProps) {
  const admin = useIsAdmin();
  const view = useMoveView({ ...sub, kind });
  const [teacher, setTeacher] = useState<TeacherPick | null>(null);
  const c = t.courseActions;
  const title = kind === 'teacher' ? c.teacher.title : c.times.title;
  const calls = teacher
    ? teacherChangeCalls(sub.studentId, teacher.teacherId)
    : timesChangeCalls(sub.studentId);
  const flow = view.data && (kind === 'times' || teacher !== null) ? view.data : null;
  const step = (): ReactNode => {
    if (view.isError) return <MoveFailed error={view.error} listed={listed} />;
    if (!view.data) return <SheetLines lines={[t.common.loading]} />;
    const { course, girl_list: made } = view.data;
    const from = { studentId: sub.studentId, currentId: course.teacherId, made };
    return <TeacherStep {...from} onPick={setTeacher} />;
  };
  const picked = { teacherId: teacher?.teacherId, review: teacher?.keep, lines: teacher?.lines };
  const target = { calls, title, override: admin, ...picked };
  const close = <Button variant="ghost" label={t.common.close} onPress={onClose} />;
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <Screen sheet>
        <BookingModeProvider value={admin ? 'admin' : 'sales'}>
          {flow ? (
            <CourseChangeFlow
              student={flow.student}
              course={flow.course}
              target={target}
              onLeave={() => (kind === 'teacher' ? setTeacher(null) : onClose())}
              onDone={onDone}
            />
          ) : (
            <>
              <ScreenHeader size="h2" title={title} trailing={close} />
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ gap: 16, paddingBottom: 32 }}
              >
                <StudentLine listed={listed} />
                {step()}
              </ScrollView>
            </>
          )}
        </BookingModeProvider>
      </Screen>
    </Modal>
  );
}
