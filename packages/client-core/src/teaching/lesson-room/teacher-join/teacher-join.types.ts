import type { TeacherJoinTarget, teacherJoinRoutes } from '@ab/shared';
import type { RouteQueryContext } from '../../../core/query';

export type TeacherJoinKeys = (typeof teacherJoinRoutes)['target']['key'];

export interface TeacherJoinTargetQuery {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<TeacherJoinTarget>;
  meta: { noPersist: true };
  gcTime: 0;
  retry: false;
}
