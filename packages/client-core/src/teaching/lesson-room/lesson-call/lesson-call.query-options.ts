import { lessonCallRoutes as routes, type LessonCallState } from '@ab/schedule';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { FamilyRingInput, LessonCallQuery, StaffRingInput } from './lesson-call.types';

const FRESH_MS = 15_000;
const RINGING_EVERY_MS = 3_000;

/** The ring changes on the callee's side (answer, decline, timeout), never by this client. */
const whileRinging = (query: { state: { data: LessonCallState | undefined } }): number | false =>
  // poll: no Realtime channel carries lesson_ring.updated to clients yet; only while it rings.
  query.state.data?.last?.state === 'ringing' ? RINGING_EVERY_MS : false;

export const lessonCallKeys = {
  staff: routes.staffState.key,
  family: routes.familyState.key,
};

export function staffLessonCallQueryOptions(call: Call, input: StaffRingInput): LessonCallQuery {
  const key = { id: input.lessonId, student: input.studentId };
  return {
    ...routeQuery(call, routes.staffState, key),
    staleTime: FRESH_MS,
    refetchInterval: whileRinging,
  };
}

export function familyLessonCallQueryOptions(call: Call, input: FamilyRingInput): LessonCallQuery {
  const key = { id: input.studentId, lessonId: input.lessonId };
  return {
    ...routeQuery(call, routes.familyState, key),
    staleTime: FRESH_MS,
    refetchInterval: whileRinging,
  };
}

/** The keys `lesson_ring.updated` invalidates, wherever the event map runs (rule 20). */
export const LESSON_RING_INVALIDATES: readonly (readonly string[])[] = [
  routes.staffState.key.all,
  routes.familyState.key.all,
];
