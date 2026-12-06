import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import type { ConfirmDialogProps } from './ConfirmDialog.types';
import { reasonIssue } from './confirm-reason';

/** The reason lives in the form; the caller sends it on its own route and shows its refusal. */
export function useConfirmDialog({ withReason, onConfirm }: ConfirmDialogProps) {
  const asked = withReason === true;
  const form = useAppForm({
    defaultValues: { reason: '' },
    onSubmit: ({ value }) => onConfirm(value.reason.trim()),
  });
  return {
    form,
    formId: useId(),
    asked,
    messages: { reason_required: t.finance.reasonRequired },
    check: ({ value }: { value: string }) => reasonIssue(value, asked),
  };
}
