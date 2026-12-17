import { TeacherCancelDialog } from '@/features/teaching/teacher';
import { MoveDialog } from '@/features/teaching/teacher-students/file/LessonPanel/MoveDialog';
import type { LessonDialogsProps } from './LessonDialogs.types';

/** The open dialog of the panel's lesson: its move, or its cancel with the package note. */
export function LessonDialogs({ lesson, dialog, tz, open, done }: LessonDialogsProps) {
  if (!lesson || !dialog) return null;
  return dialog === 'move' ? (
    <MoveDialog
      lessonId={lesson.lesson_id}
      startsAt={lesson.starts_at}
      tz={tz}
      onClose={() => open(null)}
      onDone={done}
    />
  ) : (
    <TeacherCancelDialog
      lessonId={lesson.lesson_id}
      canPropose={false}
      onPropose={() => open('move')}
      onClose={() => open(null)}
      onDone={done}
    />
  );
}
