import { defineRoute } from '@ab/core';
import { z } from 'zod';
import {
  placePreviewSchema,
  placeQuerySchema,
  placeResultSchema,
  studentAddSchema,
  studentRemoveSchema,
} from './lesson-places.schemas';

const access = {
  params: z.object({ id: z.uuid() }),
  permissions: ['booking.write'],
  tags: ['lessons'],
} as const;

/**
 * Puts a student on a booked lesson or takes one off (R-SCH-13). An assistant: 403
 * not_your_student outside their own families. 409 with the reason, nothing written.
 */
export const lessonPlaceRoutes = {
  preview: defineRoute({
    method: 'GET',
    path: '/lessons/:id/student-places',
    query: placeQuerySchema,
    response: placePreviewSchema,
    ...access,
  }),
  add: defineRoute({
    method: 'POST',
    path: '/lessons/:id/students',
    body: studentAddSchema,
    response: placeResultSchema,
    ...access,
  }),
  remove: defineRoute({
    method: 'POST',
    path: '/lessons/:id/students/remove',
    body: studentRemoveSchema,
    response: placeResultSchema,
    ...access,
  }),
};
