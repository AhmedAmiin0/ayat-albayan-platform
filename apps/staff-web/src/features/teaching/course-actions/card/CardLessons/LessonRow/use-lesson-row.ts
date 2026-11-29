import { clockOf } from '@ab/time';
import { useClock, useLessonStatusText, useViewerTz } from '@ab/web-kit';
import { dayIn } from '@/features/teaching/schedule';
import type { LessonRowProps } from './LessonRow.types';

/** Times in the viewer's zone. */
export function useLessonRow({ lesson, onOpen }: LessonRowProps) {
  const tz = useViewerTz();
  const clock = useClock();
  const status = useLessonStatusText();
  return {
    when: `${dayIn(tz)(lesson.startsAt)} · ${clockOf(new Date(lesson.startsAt), { ...clock, tz })}`,
    chip: status.chip(lesson.status),
    open: () => onOpen(lesson),
  };
}
