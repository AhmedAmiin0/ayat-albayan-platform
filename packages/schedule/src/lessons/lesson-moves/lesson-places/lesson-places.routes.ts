import { defineRoute } from '@ab/core';
import { z } from 'zod';
import {
  placedStudentsSchema,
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
 * not_your_student outside their own families, 404 lesson_not_found for a lesson none of theirs is
 * on. 409 with the reason, nothing written.
 */
export const lessonPlaceRoutes = {
  /** Who may leave, and whose place is free. */
  students: defineRoute({
    method: 'GET',
    path: '/lessons/:id/students',
    response: placedStudentsSchema,
    ...access,
  }),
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
