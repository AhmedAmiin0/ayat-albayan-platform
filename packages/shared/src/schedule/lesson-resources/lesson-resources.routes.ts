import { defineRoute } from '@ab/core';
import { z } from 'zod';
import { signedUploadSchema } from '../../reports';
import { lessonResourceUploadSchema } from './lesson-resource-limits.schemas';
import {
  lessonResourceCreateSchema,
  lessonResourceListSchema,
  lessonResourceViewSchema,
} from './lesson-resources.schemas';

const byId = z.object({ id: z.uuid() });
const own = { permissions: ['self.teacher'], tags: ['teachers'] } as const;

/**
 * The teacher's resources on the teacher's own lessons, before, during or after them; the API
 * answers 404 for an unknown lesson and 403 for another teacher's.
 */
export const teacherLessonResourceRoutes = {
  list: defineRoute({
    method: 'GET',
    path: '/teachers/me/lessons/:id/resources',
    params: byId,
    response: lessonResourceListSchema,
    ...own,
  }),
  uploadUrl: defineRoute({
    method: 'POST',
    path: '/teachers/me/lessons/:id/resources/upload-url',
    params: byId,
    body: lessonResourceUploadSchema,
    response: signedUploadSchema,
    ...own,
  }),
  /** 400 resource_path unless a file sits in this lesson's folder and is the file described. */
  create: defineRoute({
    method: 'POST',
    path: '/teachers/me/lessons/:id/resources',
    params: byId,
    body: lessonResourceCreateSchema,
    response: lessonResourceViewSchema,
    ...own,
  }),
  /** The teacher's own lesson's resource; a repeat is a no-op. */
  remove: defineRoute({
    method: 'DELETE',
    path: '/teachers/me/lesson-resources/:id',
    params: byId,
    response: 'empty',
    ...own,
  }),
};

/** Staff read a lesson's resources (lessons.read). */
export const lessonResourceRoutes = {
  list: defineRoute({
    method: 'GET',
    path: '/lessons/:id/resources',
    params: byId,
    response: lessonResourceListSchema,
    permissions: ['lessons.read'],
    tags: ['lessons'],
  }),
};

/** The family reads the resources of a lesson its student attends; anything else is 404. */
export const portalLessonResourceRoutes = {
  list: defineRoute({
    method: 'GET',
    path: '/portal/students/:id/lessons/:lessonId/resources',
    params: z.object({ id: z.uuid(), lessonId: z.uuid() }),
    response: lessonResourceListSchema,
    permissions: ['self.portal'],
    tags: ['portal'],
  }),
};
