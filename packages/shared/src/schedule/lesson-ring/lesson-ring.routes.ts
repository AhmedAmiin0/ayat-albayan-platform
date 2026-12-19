import { defineRoute } from '@ab/core';
import { z } from 'zod';
import {
  ringAnswerBodySchema,
  ringAnsweredSchema,
  ringCallSchema,
  ringStartedSchema,
  ringStateSchema,
  teacherRingBodySchema,
} from './lesson-ring.schemas';

const byId = z.object({ id: z.uuid() });
const byLesson = z.object({ id: z.uuid(), lessonId: z.uuid() });
const own = { permissions: ['self.teacher'], tags: ['teachers'] } as const;
const family = { permissions: ['self.portal'], tags: ['portal'] } as const;
const callee = { permissions: ['self.teacher', 'self.portal'], tags: ['me'] } as const;
const teacherPath = '/teachers/me/lessons/:id/ring';
const familyPath = '/portal/students/:id/lessons/:lessonId/ring';

/**
 * The ring from the lesson room (docs/76 §9). Only the lesson's own teacher rings its families
 * (403 for any other login, an admin too); a family rings from its own student's lesson card (404
 * for another family's student). A refused ring is 409 with its refusal code; a late or repeated
 * answer is 410 ring_over; a ring the login is not called by is 404 ring_not_found.
 */
export const lessonRingRoutes = {
  teacherState: defineRoute({
    method: 'GET',
    path: teacherPath,
    params: byId,
    response: ringStateSchema,
    ...own,
  }),
  teacherRing: defineRoute({
    method: 'POST',
    path: teacherPath,
    params: byId,
    body: teacherRingBodySchema,
    response: ringStartedSchema,
    ...own,
  }),
  familyState: defineRoute({
    method: 'GET',
    path: familyPath,
    params: byLesson,
    response: ringStateSchema,
    ...family,
  }),
  familyRing: defineRoute({
    method: 'POST',
    path: familyPath,
    params: byLesson,
    response: ringStartedSchema,
    ...family,
  }),
  /** The callee's call screen: still ringing, or what came of it. */
  call: defineRoute({
    method: 'GET',
    path: '/me/rings/:id',
    params: byId,
    response: ringCallSchema,
    ...callee,
  }),
  /** A decline only stops the ring and tells the caller: the lesson is never touched. */
  answer: defineRoute({
    method: 'POST',
    path: '/me/rings/:id/answer',
    params: byId,
    body: ringAnswerBodySchema,
    response: ringAnsweredSchema,
    ...callee,
  }),
};
