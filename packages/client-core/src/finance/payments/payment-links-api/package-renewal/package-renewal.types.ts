import type { packageRenewalRoutes } from '@ab/shared';
import type { RouteQueryOptions } from '../../../../core/query';

type Routes = typeof packageRenewalRoutes;

export interface PackageRenewalKeys {
  preview: Routes['preview']['key'];
}

export interface RenewalPreviewQuery extends RouteQueryOptions<Routes['preview']> {
  staleTime: number;
  gcTime: number;
}
