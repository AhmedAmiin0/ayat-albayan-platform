import type { ReportPageView, reportPageRoutes } from '@ab/shared';
import type { RouteQueryOptions } from '../../core/query';

export interface ReportPageCalls {
  byPublicId: (params: { publicId: string }) => Promise<ReportPageView>;
  byReportId: (params: { id: string }) => Promise<ReportPageView>;
}

type Routes = typeof reportPageRoutes;

export interface ReportPageKeys {
  byPublicId: Routes['byPublicId']['key'];
  byReportId: Routes['byReportId']['key'];
}

export type ReportLinkPageQuery = RouteQueryOptions<Routes['byPublicId']> & {
  retry: false;
  meta: { readonly noPersist: true };
};
