import { canJoinNow, isOpenLesson, type LessonView } from '@ab/schedule';

type JoinWindow = Parameters<typeof canJoinNow>[2];

/** No confirm while none is required; a teacher never confirms here, a family's yes still does. */
export function isConfirmable(lesson: LessonView, at: { required: boolean; teacher: boolean }) {
  return at.required && !at.teacher && lesson.allowed_events.includes('confirm');
}

/** The join button leads while an open lesson is inside its join window. */
export function isJoinable(lesson: LessonView, now: Date, win: JoinWindow) {
  return isOpenLesson(lesson.status) && canJoinNow(lesson, now, win);
}
