import { defineRoute } from '@ab/core';
import { z } from 'zod';
import {
  lessonCallStateSchema,
  ringStartedSchema,
  ringTokenBodySchema,
  staffRingBodySchema,
  staffRingQuerySchema,
} from './lesson-call.schemas';

const byId = z.object({ id: z.uuid() });
const byLesson = z.object({ id: z.uuid(), lessonId: z.uuid() });
const tags = ['classroom'] as const;
const staff = { params: byId, permissions: ['classroom.join'], tags } as const;
const family = { params: byLesson, permissions: ['self.portal'], tags: ['portal'] } as const;
const familyPath = '/portal/students/:id/lessons/:lessonId/ring';

/**
 * Ring to join (docs/79): refusals are 403 call_disabled / call_window_closed /
 * already_in_room and 409 daily_limit; a lesson the caller may not ring is 404.
 */
export const lessonCallRoutes = {
  /** The lesson's teacher or staff with lesson access rings one of its students. */
  staffRing: defineRoute({
    method: 'POST',
    path: '/lessons/:id/ring',
    body: staffRingBodySchema,
    response: ringStartedSchema,
    ...staff,
  }),
  staffState: defineRoute({
    method: 'GET',
    path: '/lessons/:id/ring',
    query: staffRingQuerySchema,
    response: lessonCallStateSchema,
    ...staff,
  }),
  /** The family of a student on the lesson rings its teacher. */
  familyRing: defineRoute({ method: 'POST', path: familyPath, response: ringStartedSchema, ...family }),
  familyState: defineRoute({
    method: 'GET',
    path: familyPath,
    response: lessonCallStateSchema,
    ...family,
  }),
};

const open = { params: byId, body: ringTokenBodySchema, isPublic: true, tags } as const;

/** From the call screen of a phone with no session: the ring's token, usable once; 410 after. */
export const publicLessonRingRoutes = {
  decline: defineRoute({
    method: 'POST',
    path: '/public/lesson-rings/:id/decline',
    response: 'empty',
    ...open,
  }),
  answer: defineRoute({
    method: 'POST',
    path: '/public/lesson-rings/:id/answer',
    response: 'empty',
    ...open,
  }),
};
