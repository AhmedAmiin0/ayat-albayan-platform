import type { LessonView } from '@ab/schedule';
import { t } from '@ab/mobile-kit';
import { useJoinOpen } from '@/classroom';
import { studentNames } from '@/today';

export function useSlimFoot(lesson: LessonView) {
  return {
    live: useJoinOpen(lesson),
    more: `${t.common.more} — ${studentNames(lesson)}`,
  };
}
