import { lessonWhenAt } from '@ab/shared';
import type { LessonView } from '@ab/schedule';
import { sameClockAt } from '@ab/time';
import { t, type Clock } from '@ab/web-kit';
import { conflictText } from '@/features/teaching/schedule/reschedule/conflict-text';
import { studentTimes, timeInCity } from '@/features/teaching/schedule/lesson/lessons';

type ZonedClock = Clock & { tz: string };

/** The teacher's own clock, only when it reads differently from the viewer's. */
export function teacherLine(lesson: LessonView, clock: ZonedClock): string | null {
  const teacherTz = lesson.teacher.tz;
  const same = sameClockAt(new Date(lesson.starts_at), { a: teacherTz, b: clock.tz });
  return same
    ? null
    : t.schedule.teacherTime.replace('{time}', timeInCity(lesson.starts_at, teacherTz, clock));
}

/** Times in the viewer's zone plus differing clocks; job-found clashes shown (R-SCH-04). */
export function detailTexts(lesson: LessonView, clock: ZonedClock) {
  const when = lessonWhenAt(new Date(lesson.starts_at), clock);
  const missed = lesson.makeup_of;
  return {
    when: `${when} ${t.schedule.viewerTime}`,
    studentLines: studentTimes(lesson, clock.tz, clock),
    teacherLine: teacherLine(lesson, clock),
    missedText: missed ? lessonWhenAt(new Date(missed.starts_at), clock) : null,
    conflictLines: lesson.conflicts.map((c) => conflictText(c, clock, lesson.teacher.tz)),
  };
}
