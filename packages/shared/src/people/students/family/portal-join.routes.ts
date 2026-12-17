import { defineRoute } from '@ab/core';
import { z } from 'zod';
import { portalJoinTargetSchema } from './portal-join.schemas';

/**
 * The family's way into one lesson from a join link (docs/71 Part 3): by lesson only, since the
 * link names no student. The api answers 404 unless the login is that lesson's guardian or student.
 */
export const portalJoinRoutes = {
  target: defineRoute({
    method: 'GET',
    path: '/portal/lessons/:lessonId/join-target',
    params: z.object({ lessonId: z.uuid() }),
    response: portalJoinTargetSchema,
    permissions: ['self.portal'],
    tags: ['portal'],
  }),
};
