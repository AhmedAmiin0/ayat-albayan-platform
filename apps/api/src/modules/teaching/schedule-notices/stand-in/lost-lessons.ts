import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import type { LostLesson } from './lost-lessons.types';

interface Taken {
  lost: readonly LostLesson[];
  actorId: string;
}
interface Loss extends Taken {
  /** Whose the course is after the change: they hear the change itself. */
  teacherId: string;
}

const isStandIns = (lesson: LostLesson): boolean => Boolean(lesson.stand_in_for);

export const hasStandIn = (lessons: readonly LostLesson[]): boolean => lessons.some(isStandIns);

/** Each teacher hears it once, for their own first of the lessons. */
function firstOfEach(lessons: readonly LostLesson[], actorId: string): ScheduleChange[] {
  const sorted = [...lessons].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const isFirst = (lesson: LostLesson) =>
    sorted.find((other) => other.teacher_id === lesson.teacher_id) === lesson;
  return sorted.filter(isFirst).map((lesson) => ({
    kind: 'lesson_cancelled',
    lessonId: lesson.id,
    actorId,
    audience: 'teacher',
  }));
}

/**
 * While somebody stands in, the lessons of one course have more than one teacher: each one who
 * loses lessons hears it once, for their own first (docs/81-hr.md §5.7). Without a stand-in: none,
 * and the change tells what it always did.
 */
export function lostLessonNotices({ lost, teacherId, actorId }: Loss): ScheduleChange[] {
  if (!hasStandIn(lost)) return [];
  return firstOfEach(
    lost.filter((lesson) => lesson.teacher_id !== teacherId),
    actorId,
  );
}

/**
 * A course or series that ends is told to nobody but whoever was called in by name for one of its
 * lessons (docs/81-hr.md §5.7).
 */
export const endedStandInNotices = ({ lost, actorId }: Taken): ScheduleChange[] =>
  firstOfEach(lost.filter(isStandIns), actorId);
