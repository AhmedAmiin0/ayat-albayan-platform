import { applyLessonEvent, type LessonEvent, type LessonView } from '@ab/schedule';
import type { ButtonVariant } from '@ab/mobile-kit';

/** docs/07 §6: the API offered the event and the state machine allows it. */
export const canDo = (lesson: LessonView, e: LessonEvent): boolean =>
  lesson.allowed_events.includes(e) && applyLessonEvent(lesson.status, e) !== null;

/** Confirm leads a scheduled lesson until its class opens; otherwise it steps back. */
export function confirmVariant(lesson: LessonView, joinOpen: boolean): ButtonVariant {
  const lead = lesson.status === 'scheduled' && !joinOpen;
  return lead ? 'primary' : 'secondary';
}
