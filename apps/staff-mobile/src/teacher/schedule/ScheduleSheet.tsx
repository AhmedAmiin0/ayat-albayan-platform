import type { LessonView } from '@ab/schedule';
import { LessonDetailsSheet } from '@/calendar';
import { TeacherSheetActions, useTimedNotice } from '@/teacher/lesson-actions';
import { Notice } from '@ab/mobile-kit';

/** Teacher variant (docs/46 C7), shared by the week and the month. */
interface ScheduleSheetProps {
  lesson: LessonView | null;
  onClose: () => void;
}

export function ScheduleSheet({ lesson, onClose }: ScheduleSheetProps) {
  const notice = useTimedNotice();
  return (
    <LessonDetailsSheet
      lesson={lesson}
      role="teacher"
      onClose={onClose}
      actions={(l) => (
        <>
          {notice.text ? <Notice message={notice.text} /> : null}
          <TeacherSheetActions lesson={l} onDone={notice.show} />
        </>
      )}
    />
  );
}
