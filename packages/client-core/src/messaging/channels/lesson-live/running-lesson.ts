import type { RunningLesson, TeacherRunningLesson, TeacherRunningLessons } from '@ab/shared';
import type { LiveReadAt, RunningLessonClock } from './lesson-live.types';

const MINUTE_MS = 60_000;

const nowOf = (at: LiveReadAt): number => Date.parse(at.serverNow) + at.elapsedMs;
const pastEnd = (lesson: RunningLesson, at: LiveReadAt): boolean =>
  nowOf(at) > Date.parse(lesson.ends_at);

/**
 * The banner's clock: «now» is the server's at the read plus the UI time shown since (rule 22),
 * so the minutes tick on screen without the client's own clock deciding anything.
 */
export function runningLessonClock(lesson: RunningLesson, at: LiveReadAt): RunningLessonClock {
  const sinceStart = nowOf(at) - Date.parse(lesson.started_at);
  const elapsedMin = Math.max(0, Math.floor(sinceStart / MINUTE_MS));
  return {
    ...{ lessonId: lesson.lesson_id, inside: lesson.inside, elapsedMin, endsAt: lesson.ends_at },
    over: pastEnd(lesson, at),
  };
}

/**
 * The teacher's running lessons by student: the chat list's live pills. Every lesson the server
 * lists stays, past ends_at too: a side whose connection dropped may join again while the other
 * keeps the room, and only the server knows who is inside (docs/72 Part 7 item 3).
 */
export function runningByStudent(
  read: TeacherRunningLessons | undefined,
): ReadonlyMap<string, TeacherRunningLesson> {
  return new Map((read?.items ?? []).map((item) => [item.student_id, item]));
}
