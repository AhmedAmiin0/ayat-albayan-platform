import type { StudentRemove } from '@ab/schedule';
import type { MessageDraft } from '@/modules/teaching/booking/core/booking.messages';
import type { PlaceWrite } from './lesson-places.types';

interface WriteInput {
  lessonId: string;
  actorId: string;
  body: StudentRemove;
}
type Place =
  | { action: 'add'; counted: boolean; messages: MessageDraft[] }
  | { action: 'remove'; counted: null; messages: [] };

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
