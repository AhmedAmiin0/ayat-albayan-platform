import type { CreateStudentValues } from '@/features/people/students/create/create-student';
import type { useCreateStudentForm } from './use-create-student-form';

export interface CreateStudentFormProps {
  onSubmit: (values: CreateStudentValues) => Promise<void>;
  onCancel: () => void;
  error: string | null;
  /** The thread's phone is read-only; program and source keep their values without a field. */
  initial?: Partial<CreateStudentValues>;
  title?: string;
}

export type CreateStudentFormState = ReturnType<typeof useCreateStudentForm>;

export type TextName = 'name' | 'guardianName' | 'guardianPhone';

export interface TextFieldSpec {
  label: string;
  check: (v: string) => string | undefined;
  dir?: string;
  type?: string;
  hint?: string;
}
