import { lessonRingRoutes, type RingCall, type RingState } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { FamilyRingInput, RingQuery } from './lesson-ring.types';

export const teacherRingStateQuery = (call: Call, lessonId: string): RingQuery<RingState> => ({
  ...routeQuery(call, lessonRingRoutes.teacherState, { id: lessonId }),
  staleTime: 0,
});

export const familyRingStateQuery = (call: Call, input: FamilyRingInput): RingQuery<RingState> => ({
  ...routeQuery(call, lessonRingRoutes.familyState, {
    id: input.studentId,
    lessonId: input.lessonId,
  }),
  staleTime: 0,
});

export const ringCallQuery = (call: Call, ringId: string): RingQuery<RingCall> => ({
  ...routeQuery(call, lessonRingRoutes.call, { id: ringId }),
  staleTime: 0,
});
