import type { RouteBody, RouteResult, RouteSpec } from '@ab/core';
import type { LessonResourceList, teacherLessonResourceRoutes } from '@ab/shared';

type Teacher = typeof teacherLessonResourceRoutes;
type Answer<R extends RouteSpec> = Promise<RouteResult<R>>;

/** One TanStack query per list endpoint: its key, its read and how long it stays fresh. */
export interface ResourceListQuery {
  queryKey: string[];
  queryFn: () => Promise<LessonResourceList>;
  staleTime: number;
}

export interface ResourceSlotInput {
  lessonId: string;
  file: RouteBody<Teacher['uploadUrl']>;
}

export interface ResourceCreateInput {
  lessonId: string;
  body: RouteBody<Teacher['create']>;
}

/** The teacher's, the staff's and the family's list, and the teacher's writes. */
export interface LessonResourcesApi {
  teacherListQuery: (lessonId: string) => ResourceListQuery;
  staffListQuery: (lessonId: string) => ResourceListQuery;
  portalListQuery: (input: { studentId: string; lessonId: string }) => ResourceListQuery;
  uploadUrl: (input: ResourceSlotInput) => Answer<Teacher['uploadUrl']>;
  create: (input: ResourceCreateInput) => Answer<Teacher['create']>;
  remove: (resourceId: string) => Answer<Teacher['remove']>;
}
