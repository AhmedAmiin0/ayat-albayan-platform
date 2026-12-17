import type { RunningLesson, TeacherRunningLesson, TeacherRunningLessons } from '@ab/shared';
import type { LiveReadAt, RunningLessonClock } from './lesson-live.types';

const MINUTE_MS = 60_000;

/**
 * The banner's clock: «now» is the server's at the read plus the UI time shown since (rule 22),
 * so the minutes tick on screen without the client's own clock deciding anything.
 */
export function runningLessonClock(lesson: RunningLesson, at: LiveReadAt): RunningLessonClock {
  const now = Date.parse(at.serverNow) + at.elapsedMs;
  const elapsedMin = Math.max(0, Math.floor((now - Date.parse(lesson.started_at)) / MINUTE_MS));
  return { lessonId: lesson.lesson_id, inside: lesson.inside, elapsedMin, endsAt: lesson.ends_at };
}

/** The teacher's running lessons by student: the chat list's live pills. */
export function runningByStudent(
  read: TeacherRunningLessons | undefined,
): ReadonlyMap<string, TeacherRunningLesson> {
  return new Map((read?.items ?? []).map((item) => [item.student_id, item]));
}
