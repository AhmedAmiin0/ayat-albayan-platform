import type { LessonView } from '@ab/schedule';
import { useRef, useState } from 'react';
import { useFocusOnChange, t, Drawer } from '@ab/web-kit';
import { AdminCourseChange } from '@/features/teaching/booking/course-change/AdminCourseChange';
import { ClassroomActions } from '@/features/teaching/classroom/join/ClassroomActions';
import { FeedbackRequestButton } from '@/features/teaching/feedback/FeedbackRequestButton';
import { LessonReportLinks } from '@/features/reporting/reports/history/LessonReportLinks';
import { LessonFilesSection } from '@/features/teaching/lesson-files';
import { CancelForm } from '@/features/teaching/schedule/reschedule/CancelForm';
import { CorrectOutcome } from '@/features/teaching/schedule/correct/CorrectOutcome';
import { EditTimeForm } from '@/features/teaching/schedule/edit-time/EditTimeForm';
import { LessonActions } from '@/features/teaching/schedule/lesson/LessonActions';
import { LessonDetails } from '@/features/teaching/schedule/lesson/LessonDetails';
import { LessonInvoice } from '@/features/teaching/schedule/lesson/LessonInvoice';
import { studentNames } from '@/features/teaching/schedule/lesson/lessons';
import { StudentPlaceButtons } from '@/features/teaching/schedule/places/StudentPlaceButtons';
import { StudentPlaceMode } from '@/features/teaching/schedule/places/StudentPlaceMode';
import { MakeupAction } from '@/features/teaching/schedule/reschedule/MakeupAction';
import { ProposalBox } from '@/features/teaching/schedule/reschedule/proposals/ProposalBox';
import { StandInChange } from '@/features/teaching/schedule/stand-in/StandInChange';
import { RescheduleForm } from '@/features/teaching/schedule/reschedule/RescheduleForm';

export interface LessonDrawerProps {
  lesson: LessonView;
  onClose: () => void;
  /** Toast after a write, for `duration` ms when it says more; the drawer closes itself. */
  onDone: (message: string, duration?: number) => void;
}

type Mode = 'view' | 'cancel' | 'reschedule' | 'editTime' | 'courseChange' | 'add' | 'remove';
const LABEL: Record<Mode, string> = {
  view: t.lessons.details,
  cancel: t.lessons.cancelTitle,
  reschedule: t.lessons.rescheduleTitle,
  editTime: t.lessons.timeEdit.title,
  courseChange: t.booking.courseChange.changeDays,
  add: t.lessons.place.add,
  remove: t.lessons.place.remove,
};

/** Names who is to be phoned, so it stays as long as on the phone app. */
const WHOM_TO_PHONE_MS = 20_000;

/** A family's request opens the move on the asked week. */
function useDrawerMode() {
  const [mode, setMode] = useState<Mode>('view');
  const [near, setNear] = useState<string | undefined>(undefined);
  const reschedule = (at?: string) => {
    setNear(at);
    setMode('reschedule');
  };
  return { mode, setMode, near, reschedule };
}

/** Admin page only, needs lessons.write. */
function CorrectSlot({ lesson }: { lesson: LessonView }) {
  return <CorrectOutcome lesson={{ ...lesson, auto: lesson.auto_held === true }} area="admin" />;
}

/** Switching form moves focus to it, since it replaced the button that had focus. */
export function LessonDrawer({ lesson, onClose, onDone }: LessonDrawerProps) {
  const { mode, setMode, near, reschedule } = useDrawerMode();
  const panel = useRef<HTMLDivElement>(null);
  useFocusOnChange(panel, mode);
  const done: typeof onDone = (...said) => {
    onDone(...said);
    onClose();
  };
  return (
    <Drawer title={studentNames(lesson) || t.lessons.details} onClose={onClose}>
      <div ref={panel} role="group" tabIndex={-1} aria-label={LABEL[mode]} className="grid gap-5 outline-none">
        {mode === 'view' && (
          <>
            <LessonDetails lesson={lesson} onEditTime={() => setMode('editTime')} />
            <StandInChange lesson={lesson} onDone={(said) => done(said, WHOM_TO_PHONE_MS)} />
            <StudentPlaceButtons lesson={lesson} onOpen={setMode} />
            <ClassroomActions lesson={lesson} />
            <LessonInvoice lesson={lesson} />
            <ProposalBox lesson={lesson} onDone={done} onPickOther={reschedule} />
            <LessonReportLinks lesson={lesson} role="admin" />
            <LessonFilesSection lessonId={lesson.id} />
            <LessonActions
              lesson={lesson}
              proposalLeads={Boolean(lesson.pending_proposal)}
              onDone={done}
              onCancel={() => setMode('cancel')}
              onReschedule={() => reschedule()}
              onChangeCourse={() => setMode('courseChange')}
            />
            <CorrectSlot lesson={lesson} />
            <MakeupAction lesson={lesson} />
            <FeedbackRequestButton lesson={lesson} />
          </>
        )}
        {mode === 'cancel' && (
          <CancelForm lesson={lesson} onBack={() => setMode('view')} onDone={done} />
        )}
        {mode === 'reschedule' && (
          <RescheduleForm lesson={lesson} near={near} onBack={() => setMode('view')} onDone={done} />
        )}
        {mode === 'editTime' && <EditTimeForm lesson={lesson} onBack={() => setMode('view')} onDone={done} />}
        <StudentPlaceMode mode={mode} lesson={lesson} onBack={() => setMode('view')} onDone={done} />
        {mode === 'courseChange' && lesson.course_subscription_id && (
          <AdminCourseChange subscriptionId={lesson.course_subscription_id} onBack={() => setMode('view')} onDone={done} />
        )}
      </div>
    </Drawer>
  );
}
