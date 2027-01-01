import type { PlaceQuery, PlaceScope, StudentRemove } from '@ab/schedule';
import type { MessageDraft } from '@/modules/teaching/booking/core/booking.messages';
import type { PlaceLesson, PlaceWrite, TargetLesson } from './lesson-places.types';

interface WriteInput {
  lessonId: string;
  actorId: string;
  body: StudentRemove;
}
type Place =
  | { action: 'add'; counted: boolean; messages: MessageDraft[] }
  | { action: 'remove'; counted: null; messages: [] };

/**
 * «This lesson and all after it» means something while the weekly rule runs. A paused rule takes
 * nobody in, and the student whose package it carries never leaves it.
 */
export function mayRepeat(lesson: PlaceLesson, { studentId, action }: PlaceQuery): boolean {
  const mayLeave = (lesson.running || lesson.paused) && lesson.owner_id !== studentId;
  return { add: lesson.running, remove: mayLeave }[action];
}

/** The same question of each choice's lessons. */
export const perScope = <T>(
  lesson: Pick<PlaceLesson, 'id'>,
  targets: readonly TargetLesson[],
  ask: (picked: ReadonlySet<string>) => T,
): Record<PlaceScope, T> => ({
  one: ask(new Set([lesson.id])),
  remaining: ask(new Set(targets.map((t) => t.lesson_id))),
});

/** The body as change_lesson_students reads it. */
export function placeWrite({ lessonId, actorId, body }: WriteInput, place: Place): PlaceWrite {
  const { seen } = body;
  return {
    ...place,
    scope: body.scope,
    actor: actorId,
    client_request_id: body.clientRequestId,
    lesson_id: lessonId,
    student_id: body.studentId,
    expected: {
      starts_at: seen.startsAt,
      ends_at: seen.endsAt,
      teacher_id: seen.teacherId,
      rule_id: seen.ruleId,
      student_ids: seen.studentIds,
      lessons: seen.lessons,
    },
  };
}
