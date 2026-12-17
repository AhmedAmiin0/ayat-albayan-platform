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
 * Whether a running lesson is still offered: the server refuses a join after ends_at, so past it
 * only a viewer already inside keeps the banner (as «time is up»), even if nobody ended the room.
 */
export const runningShown = (lesson: RunningLesson, at: LiveReadAt): boolean =>
  lesson.inside || !pastEnd(lesson, at);

/** Her running lessons still offered, on the list read's server clock. */
export const shownRunning = (
  read: TeacherRunningLessons | undefined,
  elapsedMs: number,
): TeacherRunningLesson[] => {
  const at = { serverNow: read?.server_now ?? '', elapsedMs };
  return (read?.items ?? []).filter((lesson) => runningShown(lesson, at));
};

/** The teacher's running lessons by student: the chat list's live pills. */
export function runningByStudent(
  read: TeacherRunningLessons | undefined,
  elapsedMs: number,
): ReadonlyMap<string, TeacherRunningLesson> {
  return new Map(shownRunning(read, elapsedMs).map((item) => [item.student_id, item]));
}
