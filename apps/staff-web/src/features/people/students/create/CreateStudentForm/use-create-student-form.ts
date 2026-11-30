import { useForm } from '@tanstack/react-form';
import { useId, type SubmitEvent } from 'react';
import {
  EMPTY_STUDENT,
  type CreateStudentValues,
} from '@/features/people/students/create/create-student';
import type { CreateStudentFormProps } from './CreateStudentForm.types';

/** Given initial values make the compact form; a given phone stays read-only. */
export function useCreateStudentForm({ onSubmit, initial }: CreateStudentFormProps) {
  const formId = useId();
  const defaultValues: CreateStudentValues = { ...EMPTY_STUDENT, ...initial };
  const form = useForm({ defaultValues, onSubmit: ({ value }) => onSubmit(value) });
  const compact = initial !== undefined;
  const lockedPhone = Boolean(initial?.guardianPhone);
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    void form.handleSubmit();
  };
  return { form, formId, compact, lockedPhone, submit };
}
