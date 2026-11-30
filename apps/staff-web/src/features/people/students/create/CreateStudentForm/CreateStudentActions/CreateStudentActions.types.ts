import type { CreateStudentFormState } from '@/features/people/students/create/CreateStudentForm/CreateStudentForm.types';

export interface CreateStudentActionsProps {
  state: CreateStudentFormState;
  onCancel: () => void;
}
