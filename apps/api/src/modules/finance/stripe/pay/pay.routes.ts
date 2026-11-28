import { defineRoute } from '@ab/core';
import { payPageRoutes as sharedPayPageRoutes } from '@ab/shared';
import { z } from 'zod';

const byToken = z.object({ token: z.string() });
const page = { method: 'GET', params: byToken, tags: ['stripe'], isPublic: true } as const;

/** The pages a payer's browser opens (docs/30); only the page itself is read by a client. */
export const payPageRoutes = {
  page: sharedPayPageRoutes.page,
  checkout: defineRoute({ ...page, path: '/pay/:token/checkout', response: 'redirect' }),
  done: defineRoute({ ...page, path: '/pay/:token/done', response: 'file' }),
  cancelled: defineRoute({ ...page, path: '/pay/:token/cancelled', response: 'file' }),
};
