import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import type { LostLesson } from './lost-lessons.types';

interface Loss {
  lost: readonly LostLesson[];
  /** Whose the course is after the change: they hear the change itself. */
  teacherId: string;
  actorId: string;
}

export const hasStandIn = (lessons: readonly LostLesson[]): boolean =>
  lessons.some((lesson) => Boolean(lesson.stand_in_for));

/**
 * While somebody stands in, the lessons of one course have more than one teacher: each one who
 * loses lessons hears it once, for their own first (docs/81-hr.md §5.7). Without a stand-in: none,
 * and the change tells what it always did.
 */
export function lostLessonNotices({ lost, teacherId, actorId }: Loss): ScheduleChange[] {
  if (!hasStandIn(lost)) return [];
  const theirs = lost
    .filter((lesson) => lesson.teacher_id !== teacherId)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const isFirst = (lesson: LostLesson) =>
    theirs.find((other) => other.teacher_id === lesson.teacher_id) === lesson;
  return theirs.filter(isFirst).map((lesson) => ({
    kind: 'lesson_cancelled',
    lessonId: lesson.id,
    actorId,
    audience: 'teacher',
  }));
}
