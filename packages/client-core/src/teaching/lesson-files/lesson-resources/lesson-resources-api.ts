import {
  lessonResourceRoutes,
  portalLessonResourceRoutes,
  teacherLessonResourceRoutes as teacher,
} from '@ab/shared';
import type { Call } from '../../../core/http';
import type { LessonResourcesApi } from './lesson-resources-api.types';
import { lessonResourceKeys } from './lesson-resources.keys';

/** The files' signed links last an hour: read again well before. */
const RESOURCES_STALE_MS = 30 * 60_000;

export function lessonResourcesApi(call: Call): LessonResourcesApi {
  return {
    teacherListQuery: (lessonId) => ({
      queryKey: lessonResourceKeys.teacher(lessonId),
      queryFn: () => call({ route: teacher.list, params: { id: lessonId } }),
      staleTime: RESOURCES_STALE_MS,
    }),
    staffListQuery: (lessonId) => ({
      queryKey: lessonResourceKeys.staff(lessonId),
      queryFn: () => call({ route: lessonResourceRoutes.list, params: { id: lessonId } }),
      staleTime: RESOURCES_STALE_MS,
    }),
    portalListQuery: ({ studentId, lessonId }) => ({
      queryKey: lessonResourceKeys.portal({ studentId, lessonId }),
      queryFn: () =>
        call({ route: portalLessonResourceRoutes.list, params: { id: studentId, lessonId } }),
      staleTime: RESOURCES_STALE_MS,
    }),
    uploadUrl: ({ lessonId, file }) =>
      call({ route: teacher.uploadUrl, params: { id: lessonId }, body: file }),
    create: ({ lessonId, body }) => call({ route: teacher.create, params: { id: lessonId }, body }),
    remove: (resourceId) => call({ route: teacher.remove, params: { id: resourceId } }),
  };
}
