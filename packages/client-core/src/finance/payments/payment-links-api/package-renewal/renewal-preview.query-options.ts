import { packageRenewalRoutes } from '@ab/shared';
import type { Call } from '../../../../core/http';
import { routeQuery } from '../../../../core/query';
import type { RenewalPreviewQuery } from './package-renewal.types';

/**
 * Whom the renewal message would have reached (docs/30 §6). Never kept: what stood in the way is
 * put right between two openings of the question, and a yes must rest on today's answer.
 */
export const renewalPreviewQuery = (call: Call): RenewalPreviewQuery => ({
  ...routeQuery(call, packageRenewalRoutes.preview, {}),
  staleTime: 0,
  gcTime: 0,
});
