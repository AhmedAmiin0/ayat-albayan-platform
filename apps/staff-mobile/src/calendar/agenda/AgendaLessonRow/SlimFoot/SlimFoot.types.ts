import type { LessonView } from '@ab/schedule';
import type { ReactNode } from 'react';

export interface SlimFootProps {
  lesson: LessonView;
  /** The lead when no room is live (the schedule's confirm); none leaves only ⋯. */
  lead: ReactNode;
  /** The screen's details sheet, which holds every other action. */
  onOpen: (lesson: LessonView) => void;
}
