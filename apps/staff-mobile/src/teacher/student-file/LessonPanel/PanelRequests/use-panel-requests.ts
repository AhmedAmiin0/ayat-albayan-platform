import { useFamilyRequests } from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { call, locale, t, useClockCycle } from '@ab/mobile-kit';
import type { PanelRequestsProps, PanelRequestsView } from './PanelRequests.types';

const DAY = { weekday: 'long', day: 'numeric', month: 'long' } as const;

/** The shared family requests read and answers, with times on her phone's clock. */
export function usePanelRequests(p: PanelRequestsProps): PanelRequestsView {
  const cycle = useClockCycle();
  const when = (iso: string) => dateClockText(new Date(iso), { tz: p.tz, locale, cycle }, DAY);
  return useFamilyRequests({ call, words: t.teacherLessonPanel, when, ...p });
}
