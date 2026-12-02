import { courseStopErrorCode, stopFormCheck, type StopDone } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { courseStopPreviewQuery, useStopCourse } from '@/features/teaching/course-actions/api';
import { useStopMoney } from '@/features/teaching/course-actions/refund/use-stop-money';
import type { CourseStopPreview } from '@ab/shared';
import type { StopCourseDialogProps } from './StopCourseDialog.types';

/** Only a course that is not stopped yet can be stopped; the preview names its currency. */
const previewFacts = (data: CourseStopPreview | undefined) => ({
  currency: data?.currency ?? '',
  live: data?.stopped === null,
});

const errorCodeOf = (error: Error | null) => (error ? courseStopErrorCode(error) : null);

/** One idempotency key per opening: the stop mutation lives as long as the dialog. */
export function useStopCourseDialog(props: StopCourseDialogProps) {
  const { studentId, subscriptionId } = props;
  const formId = useId();
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const preview = useQuery(courseStopPreviewQuery({ studentId, subscriptionId }));
  const { currency, live } = previewFacts(preview.data);
  const money = useStopMoney(preview.data);
  const check = stopFormCheck({ money: money.money, text: money.state.text, reason, tried });
  const ask = money.money?.ask ?? {};
  const [finished, setFinished] = useState<StopDone | null>(null);
  const stop = useStopCourse({ ...props, reason, ask, currency, onDone: setFinished });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    setTried(true);
    if (live && !check.blocked && !stop.isPending) stop.mutate();
  };
  return {
    formId,
    preview,
    money,
    check,
    finished,
    submit,
    reasonField: { value: reason, onChange: setReason, missing: check.reason },
    canStop: live && !stop.isPending,
    pending: stop.isPending,
    errorCode: errorCodeOf(preview.error ?? stop.error),
  };
}
