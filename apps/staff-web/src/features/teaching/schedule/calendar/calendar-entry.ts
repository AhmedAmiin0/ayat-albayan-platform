import { shownStatus } from '@ab/client-core';
import { clockOf } from '@ab/time';
import type { CalendarEntry, Clock, LessonStatusChip, LessonStatusText } from '@ab/web-kit';
import { studentNames } from '@/features/teaching/schedule/lesson/lessons';
import type { EntryLesson } from './calendar-entry.types';

/**
 * How a lesson reads in the week and month calendars: its start in the viewer's zone (docs/34),
 * the students, the teacher `teacher` names, and the status look and word of the setting.
 */
export function lessonEntry<L extends EntryLesson>(o: {
  words: LessonStatusText;
  clock: Clock;
  tz: string;
  teacher: (lesson: L) => string;
  /** The viewer's own word for a lesson, in place of its status. */
  word?: ((lesson: L) => LessonStatusChip | null) | undefined;
}): (lesson: L) => CalendarEntry {
  return (lesson) => ({
    time: clockOf(new Date(lesson.starts_at), { ...o.clock, tz: o.tz }),
    title: studentNames(lesson),
    detail: o.teacher(lesson),
    status: o.word?.(lesson) ?? o.words.chip(shownStatus(lesson)),
  });
}
