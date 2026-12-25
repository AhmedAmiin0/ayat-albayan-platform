import { useId } from 'react';
import { t } from '@ab/web-kit';
import { HR_ERROR_TEXT } from '@/features/people/staff/api';
import { useFirstProblem } from '@/features/people/staff/focus';
import type { StaffFormDialogProps } from './StaffFormDialog.types';

export function useStaffFormDialog({ form, messages, submitLabel }: StaffFormDialogProps) {
  const id = useId();
  useFirstProblem(id, form.store);
  return {
    id,
    texts: { ...HR_ERROR_TEXT, ...messages },
    submit: submitLabel ?? t.common.save,
  };
}
