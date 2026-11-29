import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import { MONEY_KEY } from '@/features/finance/subscriptions/api';
import { useBookedLessons } from '@/features/finance/subscriptions/cancel/package-cancel-check';
import { apiErrorText } from '@/features/finance/subscriptions/format';
import type { CancelPackageDialogProps } from './CancelPackageDialog.types';

const doneText = (lessons: number): string =>
  lessons > 0
    ? t.subscriptions.cancel.doneLessons.replace('{n}', String(lessons))
    : t.subscriptions.cancel.done;

export function useCancelPackageDialog(props: CancelPackageDialogProps) {
  const { subscriptionId, cancel, staleKey = MONEY_KEY, onDone } = props;
  const booked = useBookedLessons(subscriptionId);
  const formId = useId();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const run = useMutation({
    mutationFn: cancel,
    onSuccess: async (lessons) => {
      await queryClient.invalidateQueries({ queryKey: staleKey });
      onDone(doneText(lessons));
    },
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const text = reason.trim();
    run.mutate(text ? { reason: text } : {});
  };
  const c = t.subscriptions.cancel;
  return {
    c,
    formId,
    reason,
    setReason,
    submit,
    pending: run.isPending,
    errorText: run.isError ? apiErrorText(run.error, c.errors) : null,
    lessonsText: booked > 0 ? c.lessons.replace('{n}', String(booked)) : null,
  };
}
