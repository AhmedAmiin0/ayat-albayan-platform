import type { TeacherJoinTarget, teacherJoinRoutes } from '@ab/shared';
import type { RouteQueryContext } from '../../../core/query';

export type TeacherJoinKeys = (typeof teacherJoinRoutes)['target']['key'];

/** What decides when a link's target is read again. */
export interface TeacherJoinRead {
  state: { data: TeacherJoinTarget | undefined; status: 'pending' | 'error' | 'success' };
}

export interface TeacherJoinTargetQuery {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<TeacherJoinTarget>;
  meta: { noPersist: true };
  gcTime: 0;
  retry: false;
  refetchInterval: (query: TeacherJoinRead) => number | false;
}
