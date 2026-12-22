import { applyLessonEvent, type LessonEvent, type LessonView } from '@ab/schedule';

/** The API offered the event and the state machine allows it from the lesson's status. */
export const canDo = (lesson: LessonView, event: LessonEvent): boolean =>
  lesson.allowed_events.includes(event) && applyLessonEvent(lesson.status, event) !== null;

/** Confirm leads a row while it is still to confirm and no room is open to join. */
export const confirmLeads = (lesson: LessonView, joinOpen: boolean): boolean =>
  canDo(lesson, 'confirm') && lesson.status === 'scheduled' && !joinOpen;
