import { defineRoute } from '@ab/core';
import { z } from 'zod';
import { teacherJoinTargetSchema, teacherJoinTokenSchema } from './teacher-join.schemas';

/**
 * The staff app's read of a join link it was opened with: the signed-in teacher must be the
 * token's teacher; an unknown, expired or foreign token is the same 404.
 */
export const teacherJoinRoutes = {
  target: defineRoute({
    method: 'GET',
    path: '/teacher/join-links/:token',
    params: z.object({ token: teacherJoinTokenSchema }),
    response: teacherJoinTargetSchema,
    permissions: ['self.teacher'],
    tags: ['lessons'],
  }),
};
