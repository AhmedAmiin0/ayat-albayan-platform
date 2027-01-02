import type { LessonView, PlaceAction } from '@ab/schedule';

export interface StudentPlaceFormProps {
  lesson: LessonView;
  action: PlaceAction;
  onDone: (message: string) => void;
}
