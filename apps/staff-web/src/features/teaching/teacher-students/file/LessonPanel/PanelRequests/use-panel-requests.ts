import { useFamilyRequests } from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { call, t, useClock } from '@ab/web-kit';
import type { PanelRequestsProps, PanelRequestsView } from './PanelRequests.types';

const FIELDS = { weekday: 'long', day: 'numeric', month: 'long' } as const;

/** The shared family requests read and answers, with times on her web clock. */
export function usePanelRequests(p: PanelRequestsProps): PanelRequestsView {
  const clock = useClock();
  return useFamilyRequests({
    ...{ call, studentId: p.studentId, serverNow: p.serverNow, onDone: p.onDone },
    words: t.teacherLessonPanel,
    when: (iso) => dateClockText(new Date(iso), { tz: p.tz, ...clock }, FIELDS),
  });
}
