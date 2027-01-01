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
import { useSharedCourse } from '@/features/teaching/course-shared';
import type { CancelPackageDialogProps } from './CancelPackageDialog.types';

const doneText = (lessons: number): string =>
  lessons > 0
    ? counted(t.subscriptions.cancel.doneLessons, lessons)
    : t.subscriptions.cancel.done;

/** The booked lessons that go with it; nothing while none are, or the check did not answer. */
const lessonsText = (booked: number | null): string | null =>
  booked ? counted(t.subscriptions.cancel.lessons, booked) : null;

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
  const shared = useSharedCourse();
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
  return {
    c: t.subscriptions.cancel,
    form,
    formId: useId(),
    blocked: check.loading || check.isShared,
    refusal: check.isShared ? shared.blockText(check.shared) : null,
    messages: { ...cancelMessages(check.allowed), ...shared.messagesOf(run.error) },
    lessonsText: check.isShared ? null : lessonsText(check.booked),
  };
}
