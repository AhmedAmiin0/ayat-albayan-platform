import { reportPageRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import { routeQuery } from '../../core/query';
import type { ReportLinkPageQuery } from './report-page-api.types';

const NO_PERSIST = { noPersist: true } as const;

/**
 * A report link's page (/report/<public_id>) for a signed-in reader. The api answers anyone but
 * the report's readers with the same 404 as an unknown link, so a retry never helps. The view's
 * signed links expire, so `noPersist` keeps it off a mobile app's disk cache.
 */
export function reportLinkPageQuery(call: Call, publicId: string): ReportLinkPageQuery {
  return {
    ...routeQuery(call, reportPageRoutes.byPublicId, { publicId }),
    retry: false,
    meta: NO_PERSIST,
  };
}
