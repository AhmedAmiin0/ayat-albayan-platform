import { FAMILY_NOTICE, rescheduleState, type FamilyAction } from '@ab/client-core';
import { lessonWhenAt } from '@ab/shared';
import type { ClockOptions } from '@ab/time';
import { useId, useState } from 'react';
import { t, useClock, useFamilyAction } from '@ab/web-kit';
import type { Props, Said } from './RescheduleCard.types';

const A = t.portal.actions;

/** The asked start on the student's clock, as the request chip says it. */
const askedLine = (proposed: string, clock: ClockOptions) =>
  A.requestedLine.replace('{when}', lessonWhenAt(new Date(proposed), clock));

export function useRescheduleCard({ student, lesson, now }: Props) {
  const [asking, setAsking] = useState(false);
  const [said, setSaid] = useState<Said>(null);
  const action = useFamilyAction();
  const clock = { ...useClock(), tz: student.tz };
  const state = rescheduleState(lesson, now);
  const ids = { studentId: student.id, lessonId: lesson.id };
  const send = (a: FamilyAction) => {
    setSaid(null);
    action.send(a, () => {
      setAsking(false);
      setSaid(A[FAMILY_NOTICE[a.kind]]);
    });
  };
  const open = () => {
    action.reset();
    setAsking(true);
  };
  return {
    titleId: useId(),
    state,
    asked: state.kind === 'pending' ? askedLine(state.proposedStartsAt, clock) : null,
    asking,
    said,
    action,
    open,
    close: () => setAsking(false),
    request: (ask: { startsAt: string; note: string }) => send({ kind: 'request', ...ids, ...ask }),
    withdraw: () => send({ kind: 'withdraw', ...ids }),
  };
}
