import { myPaperRoutes, staffPaperKindRoutes, staffPaperRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery, type RouteQueryOptions, type Timed } from '../../../core/query';
import { STAFF_STALE_MS } from '../staff.keys';

type Papers = RouteQueryOptions<(typeof staffPaperRoutes)['list']>;

const FRESH = { staleTime: STAFF_STALE_MS } as const;

export const staffPapersQuery = (call: Call, id: string): Timed<Papers> => ({
  ...routeQuery(call, staffPaperRoutes.list, { id }),
  ...FRESH,
});

export const myPapersQuery = (call: Call): Timed<Papers> => ({
  ...routeQuery(call, myPaperRoutes.list, {}),
  ...FRESH,
});

export const staffPaperKindsQuery = (
  call: Call,
): Timed<RouteQueryOptions<(typeof staffPaperKindRoutes)['list']>> => ({
  ...routeQuery(call, staffPaperKindRoutes.list, {}),
  ...FRESH,
});
