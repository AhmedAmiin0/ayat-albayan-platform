import { counted } from '@ab/core';
import { mappedRouteForm } from '@ab/client-core';
import type { SubscriptionCancel } from '@ab/money';
import { subscriptionRoutes } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId } from 'react';
import { ApiError, t, useAppForm } from '@ab/web-kit';
import { z } from 'zod';
import { MONEY_KEY, refreshMoneyWrite } from '@/features/finance/subscriptions/api';
import { usePackageCancelCheck } from '@/features/finance/subscriptions/cancel/package-cancel-check';
import { moneyFormText } from '@/features/finance/subscriptions/format';
import type { CancelPackageDialogProps } from './CancelPackageDialog.types';

const doneText = (lessons: number): string =>
  lessons > 0
    ? counted(t.subscriptions.cancel.doneLessons, lessons)
    : t.subscriptions.cancel.done;

const hasLessonsBody = z.object({ code: z.literal('has_lessons') });
const isHasLessons = (error: unknown): boolean =>
  error instanceof ApiError && hasLessonsBody.safeParse(error.body).success;

/** The reason (when typed) and the booked count the person saw; none when the check failed. */
function cancelBody(input: { reason: string; booked: number | null }): SubscriptionCancel {
  const text = input.reason.trim();
  return {
    ...(text ? { reason: text } : {}),
    ...(input.booked === null ? {} : { lessons: input.booked }),
  };
}

/** A has_lessons refusal over a count that moved reads as such once the refetched check allows. */
function cancelMessages(allowed: boolean) {
  const c = t.subscriptions.cancel;
  const hasLessons = allowed ? c.lessonsChanged : c.errors.has_lessons;
  return moneyFormText({ ...c.errors, has_lessons: hasLessons });
}

export function useCancelPackageDialog(props: CancelPackageDialogProps) {
  const { subscriptionId, cancel, staleKey = MONEY_KEY, onDone } = props;
  const check = usePackageCancelCheck(subscriptionId);
  const booked = check.booked ?? 0;
  const queryClient = useQueryClient();
  const run = useMutation({
    mutationFn: cancel,
    onSuccess: async (lessons) => {
      await refreshMoneyWrite(queryClient, staleKey);
      onDone(doneText(lessons));
    },
    onError: async (error) => {
      if (isHasLessons(error)) await check.refetch();
    },
  });
  const form = useAppForm(
    mappedRouteForm({
      route: subscriptionRoutes.cancel,
      defaultValues: { reason: '' },
      send: run.mutateAsync,
      toBody: ({ reason }: { reason: string }) => cancelBody({ reason, booked: check.booked }),
    }),
  );
  const c = t.subscriptions.cancel;
  return {
    c,
    form,
    formId: useId(),
    checking: check.loading,
    messages: cancelMessages(check.allowed),
    lessonsText: booked > 0 ? counted(c.lessons, booked) : null,
  };
}
