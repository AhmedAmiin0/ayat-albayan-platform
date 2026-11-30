import type { PortalLesson, PortalStudent } from '@ab/shared';

export interface LessonOptionsBarProps {
  lesson: PortalLesson;
  student: PortalStudent;
  now: Date;
}
