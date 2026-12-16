import { portalQueries, reportLinkPageQuery } from '@ab/client-core';
import { call } from '@ab/mobile-kit';

export const portal = portalQueries(call);

export const reportLinkQuery = (publicId: string) => reportLinkPageQuery(call, publicId);
