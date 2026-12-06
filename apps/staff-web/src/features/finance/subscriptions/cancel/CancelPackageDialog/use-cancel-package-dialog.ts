import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { SubscriptionCancel } from '@ab/money';
import { useId, useState, type SubmitEvent } from 'react';
import { ApiError, t } from '@ab/web-kit';
import { z } from 'zod';
import { MONEY_KEY } from '@/features/finance/subscriptions/api';
import { usePackageCancelCheck } from '@/features/finance/subscriptions/cancel/package-cancel-check';
import { apiErrorText } from '@/features/finance/subscriptions/format';
import type { CancelPackageDialogProps } from './CancelPackageDialog.types';

const doneText = (lessons: number): string =>
  lessons > 0
    ? t.subscriptions.cancel.doneLessons.replace('{n}', String(lessons))
    : t.subscriptions.cancel.done;

const hasLessonsBody = z.object({ code: z.literal('has_lessons') });
const isHasLessons = (error: unknown): boolean =>
  error instanceof ApiError && hasLessonsBody.safeParse(error.body).success;

/** A refusal over a count that moved, once the refetched check allows the cancel again. */
const countChanged = (error: unknown, allowed: boolean): boolean =>
  isHasLessons(error) && allowed;

/** The reason (when typed) and the booked count the person saw; none when the check failed. */
function cancelBody(input: { reason: string; booked: number | null }): SubscriptionCancel {
  const text = input.reason.trim();
  return {
    ...(text ? { reason: text } : {}),
    ...(input.booked === null ? {} : { lessons: input.booked }),
  };
}

function errorText(error: unknown, ctx: { allowed: boolean; c: typeof t.subscriptions.cancel }) {
  return countChanged(error, ctx.allowed)
    ? ctx.c.lessonsChanged
    : apiErrorText(error, ctx.c.errors);
}

export function useCancelPackageDialog(props: CancelPackageDialogProps) {
  const { subscriptionId, cancel, staleKey = MONEY_KEY, onDone } = props;
  const check = usePackageCancelCheck(subscriptionId);
  const booked = check.booked ?? 0;
  const formId = useId();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const run = useMutation({
    mutationFn: cancel,
    onSuccess: async (lessons) => {
      await queryClient.invalidateQueries({ queryKey: staleKey });
      onDone(doneText(lessons));
    },
    onError: async (error) => {
      if (isHasLessons(error)) await check.refetch();
    },
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    e.stopPropagation();
    run.mutate(cancelBody({ reason, booked: check.booked }));
  };
  const c = t.subscriptions.cancel;
  return {
    c,
    formId,
    reason,
    setReason,
    submit,
    pending: run.isPending,
    checking: check.loading,
    errorText: run.isError ? errorText(run.error, { allowed: check.allowed, c }) : null,
    lessonsText: booked > 0 ? c.lessons.replace('{n}', String(booked)) : null,
  };
}
