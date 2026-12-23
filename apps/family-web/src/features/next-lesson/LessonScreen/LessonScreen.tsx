import { LastReport } from '@/features/next-lesson/LastReport';
import { LessonResources } from '@/features/next-lesson/LessonResources';
import { NextLessonCard } from '@/features/next-lesson/NextLessonCard';
import { RescheduleCard } from '@/features/next-lesson/RescheduleCard';
import type { Props } from './LessonScreen.types';
import { useLessonScreen } from './use-lesson-screen';

/**
 * docs/72 Part 7 item 7, in this order: the next lesson with its way in, its resources, the last
 * held lesson's resources, the last report, then the request to change the time.
 */
export function LessonScreen({ student, own, answers }: Props) {
  const { next, now, previous, prepare } = useLessonScreen(student.id);
  return (
    <div className="grid gap-4">
      <NextLessonCard student={student} own={own} answers={answers} />
      {next && <LessonResources studentId={student.id} lessonId={next.id} />}
      {previous && <LessonResources studentId={student.id} lessonId={previous} previous />}
      {prepare && <LastReport student={student} prepare={prepare} />}
      {next && <RescheduleCard student={student} lesson={next} now={now} />}
    </div>
  );
}
