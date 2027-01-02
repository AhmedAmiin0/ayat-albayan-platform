import { StatusChip } from '@ab/mobile-kit';
import { AgendaLessonRow } from '@/calendar/agenda/AgendaLessonRow';
import type { DayLessonProps } from './DayLesson.types';

/** One lesson of the day, with the viewer's own word where they have one. */
export function DayLesson({ word, lesson, ...row }: DayLessonProps) {
  const own = word?.(lesson);
  return (
    <AgendaLessonRow
      {...row}
      lesson={lesson}
      word={own?.label}
      chip={own ? <StatusChip {...own} size="sm" /> : undefined}
    />
  );
}
