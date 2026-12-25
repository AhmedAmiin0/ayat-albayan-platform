import { shownStatus } from '@ab/client-core';
import { clockOf } from '@ab/time';
import type { CalendarEntry, Clock, LessonStatusText } from '@ab/web-kit';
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
}): (lesson: L) => CalendarEntry {
  return (lesson) => ({
    time: clockOf(new Date(lesson.starts_at), { ...o.clock, tz: o.tz }),
    title: studentNames(lesson),
    detail: o.teacher(lesson),
    status: o.words.chip(shownStatus(lesson)),
  });
}
