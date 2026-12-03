import { useClock } from '@ab/web-kit/lib/clock';
import { lessonLine, lessonTitle } from '@ab/web-kit/portal/recordings/lesson-words';
import { HEADING } from './lesson-head.helpers';
import type { Props } from './LessonHead.types';

/** On the student's clock. */
export function useLessonHead({ view, student, level }: Props) {
  const clock = { ...useClock(), tz: student.tz };
  return {
    Heading: HEADING[level],
    title: lessonTitle(view.lesson_starts_at, clock),
    line: lessonLine(view, { name: student.name, clock }),
  };
}
