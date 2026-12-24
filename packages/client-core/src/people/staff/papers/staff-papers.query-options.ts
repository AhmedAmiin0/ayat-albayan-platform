import { myPaperRoutes, staffPaperKindRoutes, staffPaperRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery, type RouteQueryOptions, type Timed, type Unsaved } from '../../../core/query';
import { PAPERS_FRESH, STAFF_STALE_MS } from '../staff.keys';

type Papers = RouteQueryOptions<(typeof staffPaperRoutes)['list']>;

export const staffPapersQuery = (call: Call, id: string): Timed<Unsaved<Papers>> => ({
  ...routeQuery(call, staffPaperRoutes.list, { id }),
  ...PAPERS_FRESH,
});

export const myPapersQuery = (call: Call): Timed<Unsaved<Papers>> => ({
  ...routeQuery(call, myPaperRoutes.list, {}),
  ...PAPERS_FRESH,
});

export const staffPaperKindsQuery = (
  call: Call,
): Timed<RouteQueryOptions<(typeof staffPaperKindRoutes)['list']>> => ({
  ...routeQuery(call, staffPaperKindRoutes.list, {}),
  staleTime: STAFF_STALE_MS,
});
