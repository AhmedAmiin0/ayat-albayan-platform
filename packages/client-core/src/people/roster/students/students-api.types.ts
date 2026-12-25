import type { RouteBody, RouteQuery, RouteResult } from '@ab/core';
import type { studentRoutes } from '@ab/shared';

type Routes = typeof studentRoutes;
type Answer<K extends keyof Routes> = Promise<RouteResult<Routes[K]>>;

/** POST /students as the clients send it. */
export type StudentCreateBody = RouteBody<Routes['create']>;

export interface MergeStudents {
  keptId: string;
  mergedId: string;
}

export interface StudentCalls {
  list: (query: RouteQuery<Routes['list']>, signal?: AbortSignal) => Answer<'list'>;
  get: (id: string) => Answer<'get'>;
  /** Without a student: every active teacher. */
  teacherOptions: (query?: RouteQuery<Routes['teacherOptions']>) => Answer<'teacherOptions'>;
  statusCounts: (filters: RouteQuery<Routes['statusCounts']>) => Answer<'statusCounts'>;
  create: (body: StudentCreateBody) => Answer<'create'>;
  update: (id: string, patch: RouteBody<Routes['update']>) => Answer<'update'>;
  merge: (pair: MergeStudents) => Answer<'merge'>;
}
