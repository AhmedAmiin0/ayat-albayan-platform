import type { LessonView } from '@ab/schedule';
import type { CorrectBy } from '@/features/teaching/schedule/correct/correct-by';

export interface CancelFormProps {
  lesson: LessonView;
  onBack: () => void;
  onDone: (message: string) => void;
  /** This lesson only, preselected by `correction`; the API records or corrects auto-held. */
  correction?: CorrectBy | undefined;
}
