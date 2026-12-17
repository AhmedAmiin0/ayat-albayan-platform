import { useMaterialLessons } from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { call, locale, t, useClockCycle } from '@ab/mobile-kit';
import type { LessonMaterialsProps, LessonMaterialsView } from './LessonMaterials.types';

const DAY = { weekday: 'short', day: 'numeric', month: 'short' } as const;

/** The shared materials lesson pick, with the lessons' days on her phone's clock. */
export function useLessonMaterials(p: LessonMaterialsProps): LessonMaterialsView {
  const cycle = useClockCycle();
  const when = (iso: string) => dateClockText(new Date(iso), { tz: p.tz, locale, cycle }, DAY);
  return useMaterialLessons({ call, words: t.teacherLessonPanel.resources, when, ...p });
}
