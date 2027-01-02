import type { LessonView, PlaceAction } from '@ab/schedule';

export interface StudentPlaceFormProps {
  lesson: LessonView;
  action: PlaceAction;
  onBack: () => void;
  onDone: (message: string) => void;
}
