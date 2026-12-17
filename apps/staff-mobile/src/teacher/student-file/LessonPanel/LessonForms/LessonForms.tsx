import { TeacherCancelForm } from '@/teacher/lesson-actions';
import { MoveForm } from '@/teacher/student-file/LessonPanel/MoveForm';
import type { LessonFormsProps } from './LessonForms.types';

/** The open form under the actions: the move, or the cancel with its package note. */
export function LessonForms({ lesson, form, tz, open, done }: LessonFormsProps) {
  if (!lesson || !form) return null;
  return form === 'move' ? (
    <MoveForm
      lessonId={lesson.lesson_id}
      startsAt={lesson.starts_at}
      tz={tz}
      onClose={() => open(null)}
      onDone={done}
    />
  ) : (
    <TeacherCancelForm lessonId={lesson.lesson_id} onClose={() => open(null)} onDone={done} />
  );
}
