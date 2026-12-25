import { useSelector } from '@tanstack/react-form';
import { useId } from 'react';
import { t } from '@ab/web-kit';
import { HR_ERROR_TEXT } from '@/features/people/staff/api';
import { useFirstProblem } from '@/lib/dom/first-problem';
import type { StaffFormDialogProps } from './StaffFormDialog.types';

export function useStaffFormDialog(props: StaffFormDialogProps) {
  const { form, messages, submitLabel, onClose } = props;
  const id = useId();
  const busy = useSelector(form.store, (s) => s.isSubmitting);
  const tries = useSelector(form.store, (s) => (s.isSubmitting ? 0 : s.submissionAttempts));
  useFirstProblem(id, tries);
  return {
    id,
    texts: { ...HR_ERROR_TEXT, ...messages },
    submit: submitLabel ?? t.common.save,
    busy,
    /** Nothing on its way: a form closed too early would hide that it was refused. */
    leave: () => (busy ? undefined : onClose()),
  };
}
