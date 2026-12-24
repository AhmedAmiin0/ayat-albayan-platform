import {
  staffDepartmentRoutes,
  staffEndingRoutes,
  staffRoutes,
  type StaffListQuery,
} from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery, type RouteQueryOptions, type Timed } from '../../../core/query';
import { STAFF_STALE_MS } from '../staff.keys';

type Files = typeof staffRoutes;

const timed = <T extends object>(options: T): Timed<T> => ({
  ...options,
  staleTime: STAFF_STALE_MS,
});

/** One page; the cursor is part of the key, so «previous» reads the cache. */
export const staffPageQuery = (
  call: Call,
  query: StaffListQuery,
): Timed<RouteQueryOptions<Files['list']>> => timed(routeQuery(call, staffRoutes.list, query));

export const staffFileQuery = (call: Call, id: string): Timed<RouteQueryOptions<Files['one']>> =>
  timed(routeQuery(call, staffRoutes.one, { id }));

/** What is still open for somebody who leaves. */
export const staffEndingQuery = (
  call: Call,
  id: string,
): Timed<RouteQueryOptions<(typeof staffEndingRoutes)['open']>> =>
  timed(routeQuery(call, staffEndingRoutes.open, { id }));

/** The teachers and staff logins not entered yet («أضف الموجودين»). */
export const staffCandidatesQuery = (call: Call): Timed<RouteQueryOptions<Files['candidates']>> =>
  timed(routeQuery(call, staffRoutes.candidates, {}));

export const staffDepartmentsQuery = (
  call: Call,
): Timed<RouteQueryOptions<(typeof staffDepartmentRoutes)['list']>> =>
  timed(routeQuery(call, staffDepartmentRoutes.list, {}));

/** The signed-in person's own row; 404 without one. */
export const staffMeQuery = (call: Call): Timed<RouteQueryOptions<Files['me']>> =>
  timed(routeQuery(call, staffRoutes.me, {}));
