import { courseStopBody, mappedRouteForm, STOP_MONEY_START, stopFormCheck } from '@ab/client-core';
import type { StopDone, StopMoneyState } from '@ab/client-core';
import { courseStopRoutes } from '@ab/shared';
import { useSelector } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useAppForm } from '@ab/web-kit';
import { usePermissions } from '@/features/people/auth';
import { courseStopPreviewQuery, useStopCourse } from '@/features/teaching/course-actions/api';
import { stopMoneyView } from '@/features/teaching/course-actions/refund/stop-money-view';
import type { StopCourseDialogProps } from './StopCourseDialog.types';
import { stopIssues } from './stop-issues';

type StopValues = StopMoneyState & { reason: string };
const START: StopValues = { ...STOP_MONEY_START, reason: '' };

/** Stops the course, keeps the money unless refunded; one idempotency key per opening. */
export function useStopCourseDialog({ studentId, subscriptionId }: StopCourseDialogProps) {
  const [clientRequestId] = useState(() => crypto.randomUUID());
  const [finished, setFinished] = useState<StopDone | null>(null);
  const preview = useQuery(courseStopPreviewQuery({ studentId, subscriptionId }));
  const holds = usePermissions().can('subscriptions.refund');
  const stop = useStopCourse({
    studentId,
    currency: preview.data?.currency ?? '',
    onDone: setFinished,
  });
  const read = (v: StopValues, tried: boolean) => {
    const view = stopMoneyView({ preview: preview.data, state: v, holds });
    const check = stopFormCheck({ money: view.money, text: v.text, reason: v.reason, tried });
    return { view, check };
  };
  const form = useAppForm(
    mappedRouteForm({
      route: courseStopRoutes.stop,
      defaultValues: START,
      send: stop.mutateAsync,
      check: (v) => stopIssues(read(v, true).check),
      toBody: (v) => {
        const ask = read(v, true).view.money?.ask ?? {};
        return courseStopBody({ subscriptionId, reason: v.reason, clientRequestId, ask });
      },
    }),
  );
  const values = useSelector(form.store, (s) => s.values);
  const tried = useSelector(form.store, (s) => s.submissionAttempts > 0);
  const onLine = useSelector(form.store, (s) => s.errorMap.onSubmit?.form !== undefined);
  const live = read(values, tried);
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
    finished,
    money: { ...live.view, set },
    liveMoney: onLine ? null : live.check.money,
    open: preview.data?.stopped === null,
    sending: stop.isPending,
  };
}
