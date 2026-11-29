import type { LessonView } from '@ab/schedule';
import type { EditTimeFormState } from '@/features/teaching/schedule/edit-time/EditTimeForm/EditTimeForm.types';

export interface EditTimeChangeProps {
  lesson: LessonView;
  form: EditTimeFormState;
}
