import type { RouteKeyInput } from '@ab/core';
import { standInRoutes, touchedLessonsRoute } from '@ab/shared';
import type { Call } from '../../../../core/http';
import { routeQuery, type RouteQueryOptions, type Timed } from '../../../../core/query';
import type { CoverSource } from './stand-in.types';
import { touchedLessonsKey } from './time-off.keys';

type Routes = typeof standInRoutes;

/** A decision or its event refreshes these at once; a stale read only waits this long. */
const FRESH = { staleTime: 30_000 } as const;

/** The leaves that still have open lessons. */
export const leavesWithLessonsQuery = (call: Call): Timed<RouteQueryOptions<Routes['leaves']>> => ({
  ...routeQuery(call, standInRoutes.leaves, {}),
  ...FRESH,
});

const COVER_READS: Readonly<
  Record<
    CoverSource['kind'],
    (call: Call, source: CoverSource) => RouteQueryOptions<Routes['rows']>
  >
> = {
  leave: (call, { timeOffId }) => routeQuery(call, standInRoutes.rows, { timeOffId }),
};

/** The rows that need another teacher; every source answers the same list. */
export const coverListQuery = (
  call: Call,
  source: CoverSource,
): Timed<RouteQueryOptions<Routes['rows']>> => ({
  ...COVER_READS[source.kind](call, source),
  ...FRESH,
});

/** Everybody the rule allows for one lesson, best first. */
export const standInTeachersQuery = (
  call: Call,
  lessonId: string,
): Timed<RouteQueryOptions<Routes['teachers']>> => ({
  ...routeQuery(call, standInRoutes.teachers, { id: lessonId }),
  ...FRESH,
});

/**
 * The booked lessons a day off would touch, read before it is saved: always fresh, and keyed under
 * the teacher's days off, so a write to them refreshes it too.
 */
export const touchedLessonsQuery = (
  call: Call,
  input: RouteKeyInput<typeof touchedLessonsRoute>,
): Timed<RouteQueryOptions<typeof touchedLessonsRoute>> => ({
  ...routeQuery(call, touchedLessonsRoute, input),
  queryKey: touchedLessonsKey(input),
  staleTime: 0,
});
