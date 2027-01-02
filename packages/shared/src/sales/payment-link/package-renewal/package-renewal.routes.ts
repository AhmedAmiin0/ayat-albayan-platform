import { defineRoute } from '@ab/core';
import { renewalPreviewSchema } from './package-renewal.schemas';

/** The renewal message of finished packages (docs/30 §6): read only. */
export const packageRenewalRoutes = {
  /** The packages that finished lately, and what the platform would have done about each. */
  preview: defineRoute({
    method: 'GET',
    path: '/admin/package-renewals/preview',
    response: renewalPreviewSchema,
    permissions: ['notifications.manage'],
    tags: ['notifications'],
  }),
};
