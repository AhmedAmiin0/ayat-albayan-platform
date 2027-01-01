import {
  courseStopBody,
  courseStopErrorCode,
  mappedRouteForm,
  STOP_MONEY_START,
  stopFormCheck,
} from '@ab/client-core';
import type { StopDone, StopMoneyState } from '@ab/client-core';
import { courseStopRoutes, type CourseStopPreview } from '@ab/shared';
import { useSelector } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { usePermissions } from '@/features/people/auth';
import { courseStopPreviewQuery, useStopCourse } from '@/features/teaching/course-actions/api';
import { stopMoneyView } from '@/features/teaching/course-actions/refund/stop-money-view';
import { useSharedCourse } from '@/lib/course-shared';
import type { StopCourseDialogProps } from './StopCourseDialog.types';
import { stopIssues } from './stop-issues';

type StopValues = StopMoneyState & { reason: string };
const START: StopValues = { ...STOP_MONEY_START, reason: '' };

interface StopContext {
  preview: CourseStopPreview | undefined;
  holds: boolean;
}

/** The money view and the stop check of one set of values. */
function readStop(ctx: StopContext, v: StopValues, tried: boolean) {
  const view = stopMoneyView({ preview: ctx.preview, state: v, holds: ctx.holds });
  const check = stopFormCheck({ money: view.money, text: v.text, reason: v.reason, tried });
  return { view, check };
}

/** The done sheet's props once the stop went through. */
const doneView = (finished: StopDone | null, props: StopCourseDialogProps) =>
  finished && { done: finished, chat: props.chat, onClose: () => props.onDone(finished.head) };

/** Why the sheet did not open; a shared course names who to take off first. */
function useRefusal(error: Error | null): string | null {
  const shared = useSharedCourse();
  if (!error) return null;
  return shared.textOf(error) ?? t.courseActions.errors[courseStopErrorCode(error)];
}

/** Stops the course, keeps the money unless refunded; one idempotency key per opening. */
export function useStopCourseDialog(props: StopCourseDialogProps) {
  const { studentId, subscriptionId } = props;
  const [clientRequestId] = useState(() => crypto.randomUUID());
  const [finished, setFinished] = useState<StopDone | null>(null);
  const preview = useQuery(courseStopPreviewQuery({ studentId, subscriptionId }));
  const holds = usePermissions().can('subscriptions.refund');
  const stop = useStopCourse({
    studentId,
    currency: preview.data?.currency ?? '',
    onDone: setFinished,
  });
  const ctx = { preview: preview.data, holds };
  const form = useAppForm(
    mappedRouteForm({
      route: courseStopRoutes.stop,
      defaultValues: START,
      send: stop.mutateAsync,
      check: (v) => stopIssues(readStop(ctx, v, true).check),
      toBody: (v) => {
        const ask = readStop(ctx, v, true).view.money?.ask ?? {};
        return courseStopBody({ subscriptionId, reason: v.reason, clientRequestId, ask });
      },
    }),
  );
  const values = useSelector(form.store, (s) => s.values);
  const tried = useSelector(form.store, (s) => s.submissionAttempts > 0);
  const onLine = useSelector(form.store, (s) => s.errorMap.onSubmit?.form !== undefined);
  const live = readStop(ctx, values, tried);
  const set = (patch: Partial<StopMoneyState>) => {
    const next = { ...values, ...patch };
    form.setFieldValue('mode', next.mode);
    form.setFieldValue('refundChoice', next.refundChoice);
    form.setFieldValue('oweChoice', next.oweChoice);
    form.setFieldValue('text', next.text);
  };
  return {
    form,
    formId: useId(),
    preview,
    refusal: useRefusal(preview.error),
    done: doneView(finished, props),
    money: { ...live.view, set },
    liveMoney: onLine ? null : live.check.money,
    open: !preview.error && preview.data?.stopped === null,
    sending: stop.isPending,
  };
}
