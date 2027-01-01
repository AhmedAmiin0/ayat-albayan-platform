import { studentRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { TaughtChild, TeachersForQuery } from './teacher-list.types';
import { teachersFor } from './teachers-for-all';

const KEPT_MS = 5 * 60_000;

/**
 * Who may teach this child (R-OPEN); without one, every active teacher. That plain list is kept
 * for a while; a child's own follows the file, so it goes by the page's default.
 * Without routeQuery, and the route is read inside: a module that does either at its top is loaded
 * with the first page, and this one would take the students' schemas along.
 */
export function teachersForQuery(call: Call, child: TaughtChild = {}): TeachersForQuery {
  const route = studentRoutes.teacherOptions;
  const asked = teachersFor(child);
  const isPlain = Object.keys(asked).length === 0;
  return {
    queryKey: route.key.of(asked),
    queryFn: (context) => call({ route, query: asked, signal: context?.signal }),
    ...(isPlain ? { staleTime: KEPT_MS } : {}),
  };
}
