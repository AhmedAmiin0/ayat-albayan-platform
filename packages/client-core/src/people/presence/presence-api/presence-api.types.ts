import type { presenceRoutes } from '@ab/shared';
import type { RouteQueryOptions } from '../../../core/query';

export type PresenceSelfQuery = RouteQueryOptions<(typeof presenceRoutes)['self']> & {
  staleTime: number;
};
