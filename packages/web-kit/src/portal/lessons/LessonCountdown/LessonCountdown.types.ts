import type { LessonClock } from '@ab/client-core';
import type { PortalLesson } from '@ab/shared';

export type Shown = LessonClock['kind'];

export interface LessonCountdownProps {
  lesson: PortalLesson;
  now: Date;
}
