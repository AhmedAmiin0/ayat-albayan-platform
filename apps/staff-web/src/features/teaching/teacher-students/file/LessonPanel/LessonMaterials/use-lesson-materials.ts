import { useMaterialLessons } from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { call, t, useClock } from '@ab/web-kit';
import type { LessonMaterialsProps, LessonMaterialsView } from './LessonMaterials.types';

const FIELDS = { weekday: 'short', day: 'numeric', month: 'short' } as const;

/** The shared materials lesson pick, with the lessons' days on her web clock. */
export function useLessonMaterials(p: LessonMaterialsProps): LessonMaterialsView {
  const clock = useClock();
  return useMaterialLessons({
    ...{ call, studentId: p.studentId, next: p.next, serverNow: p.serverNow },
    words: t.teacherLessonPanel.resources,
    when: (iso) => dateClockText(new Date(iso), { tz: p.tz, ...clock }, FIELDS),
  });
}
