import { FAMILY_NOTICE, rescheduleState, type FamilyAction } from '@ab/client-core';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { useFamilyAction, useFamilyClock } from '@/portal';
import type { AskInput, RescheduleCardProps } from './RescheduleCard.types';

export function useRescheduleCard({ lesson, student, now }: RescheduleCardProps) {
  const [asking, setAsking] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const action = useFamilyAction();
  const clock = { ...useFamilyClock(), tz: student.tz };
  const ids = { studentId: student.id, lessonId: lesson.id };
  const send = (a: FamilyAction) => {
    setSaid(null);
    action.send(a, () => {
      setAsking(false);
      setSaid(t.portal.actions[FAMILY_NOTICE[a.kind]]);
    });
  };
  return {
    state: rescheduleState(lesson, now),
    clock,
    asking,
    said,
    busy: action.busy,
    error: action.error,
    open: () => {
      action.reset();
      setAsking(true);
    },
    close: () => setAsking(false),
    request: (ask: AskInput) => send({ kind: 'request', ...ids, ...ask }),
    withdraw: () => send({ kind: 'withdraw', ...ids }),
  };
}
