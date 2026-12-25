import { useId } from 'react';
import { t } from '@ab/web-kit';
import { HR_ERROR_TEXT } from '@/features/people/staff/api';
import type { StaffFormDialogProps } from './StaffFormDialog.types';

export function useStaffFormDialog({ messages, submitLabel }: StaffFormDialogProps) {
  return {
    id: useId(),
    texts: { ...HR_ERROR_TEXT, ...messages },
    submit: submitLabel ?? t.common.save,
  };
}
