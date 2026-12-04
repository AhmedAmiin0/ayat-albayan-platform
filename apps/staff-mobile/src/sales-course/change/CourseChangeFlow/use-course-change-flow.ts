import { useServerNow } from '@ab/client-core';
import { changePicks, changePrefillFrom } from '@ab/shared';
import { useState } from 'react';
import { dayStartUtc } from '@/booking';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { requestId as newRequestId } from '@/core/lib/http/request-id';
import { changeRequest, withOverride } from '@/sales-course/change/change-body';
import { useChangeCourse } from '@/sales-course/change/change-queries';
import type { CourseChangeFlowProps } from './CourseChangeFlow.types';

type Step = 'slot' | 'review';

export function useCourseChangeFlow({ course, onLeave, onDone, target }: CourseChangeFlowProps) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const [step, setStep] = useState<Step>(target?.review ? 'review' : 'slot');
  const now = useServerNow();
  const [first] = useState(() => changePicks(course, now));
  const [opens] = useState(() => changePrefillFrom(course, now));
  const [picks, setPicks] = useState(() => first.map((p) => p.at));
  const [requestId] = useState(newRequestId);
  const change = useChangeCourse(target?.calls);
  const from = dayStartUtc(opens, course.tz).toISOString();
  const draft = { subscriptionId: course.subscriptionId, picks, tz: course.tz, requestId };
  const body = changeRequest({ ...draft, prefilled: first });
  const go = (next: Step) => {
    change.reset();
    setStep(next);
  };
  const back = () => {
    const leave = step === 'slot' ? onLeave : () => go('slot');
    (change.isSuccess ? onDone : leave)();
  };
  const submit = (reason: string | undefined) => {
    if (body) change.mutate(withOverride(body, reason));
  };
  const viewer = { tz, cycle };
  const need = course.perWeek ?? course.days.length;
  const multi = { picks, onChange: setPicks, onNext: () => go('review'), need };
  return { viewer, step, opens, from, picks, multi, change, body, go, back, submit };
}
