import { defineRoute } from '@ab/core';
import { assetStatementSchema } from '@ab/shared';
import { z } from 'zod';

/**
 * Android's App Links check reads this file on the api host (docs/72 Part 6); no client calls it.
 * The path is fixed by the Digital Asset Links protocol.
 */
export const appLinksRoutes = {
  assetLinks: defineRoute({
    method: 'GET',
    path: '/.well-known/assetlinks.json',
    response: z.array(assetStatementSchema).min(1),
    tags: ['app-links'],
    isPublic: true,
  }),
};
