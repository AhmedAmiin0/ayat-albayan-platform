import type { LessonView, PlaceAction } from '@ab/schedule';

export interface StudentPlaceButtonsProps {
  lesson: LessonView;
  onOpen: (action: PlaceAction) => void;
}
