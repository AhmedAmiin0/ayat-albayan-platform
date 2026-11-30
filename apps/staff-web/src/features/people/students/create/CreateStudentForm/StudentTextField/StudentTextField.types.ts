import type {
  CreateStudentFormState,
  TextName,
} from '@/features/people/students/create/CreateStudentForm/CreateStudentForm.types';

export interface StudentTextFieldProps {
  state: CreateStudentFormState;
  name: TextName;
}
