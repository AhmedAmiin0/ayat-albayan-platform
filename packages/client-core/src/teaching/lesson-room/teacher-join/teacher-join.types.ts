import type { TeacherJoinTarget, teacherJoinRoutes } from '@ab/shared';
import type { RouteQueryContext } from '../../../core/query';

export type TeacherJoinKeys = (typeof teacherJoinRoutes)['target']['key'];

/** What decides when a link's target is read again. */
export interface TeacherJoinRead {
  /** The last answer, kept while newer reads fail. */
  data: TeacherJoinTarget | undefined;
  /** Why the newest read failed; null once one is answered. */
  error: Error | null;
  /** Every read of this link that failed. */
  errorUpdateCount: number;
}

export interface TeacherJoinTargetQuery {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<TeacherJoinTarget>;
  meta: { noPersist: true };
  gcTime: 0;
  retry: false;
  refetchInterval: (query: { state: TeacherJoinRead }) => number | false;
}
