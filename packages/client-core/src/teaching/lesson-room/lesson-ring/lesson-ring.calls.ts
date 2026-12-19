import { lessonRingRoutes, type RingAnswered, type RingStarted } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { AnswerRingInput, FamilyRingInput, TeacherRingInput } from './lesson-ring.types';

export const teacherRing = (call: Call, input: TeacherRingInput): Promise<RingStarted> =>
  call({
    route: lessonRingRoutes.teacherRing,
    params: { id: input.lessonId },
    body: { studentId: input.studentId },
  });

export const familyRing = (call: Call, input: FamilyRingInput): Promise<RingStarted> =>
  call({
    route: lessonRingRoutes.familyRing,
    params: { id: input.studentId, lessonId: input.lessonId },
  });

/** A 410 ring_over means the ring stopped first: the call screen shows it as over. */
export const answerRing = (call: Call, input: AnswerRingInput): Promise<RingAnswered> =>
  call({
    route: lessonRingRoutes.answer,
    params: { id: input.ringId },
    body: { answer: input.answer },
  });
