import type { CourseCardLesson } from '@ab/shared';

export interface LessonRowProps {
  lesson: CourseCardLesson;
  onOpen: (lesson: CourseCardLesson) => void;
}
