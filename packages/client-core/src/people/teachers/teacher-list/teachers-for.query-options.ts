import { studentRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { TaughtChild, TeachersForQuery } from './teacher-list.types';
import { teachersFor } from './teachers-for-all';

const KEPT_MS = 5 * 60_000;

export const teachersForKeys = studentRoutes.teacherOptions.key;

/**
 * Who may teach this child (R-OPEN); without one, every active teacher. That plain list is kept
 * for a while; a child's own follows the file, so it goes by the page's default.
 */
export function teachersForQuery(call: Call, child: TaughtChild = {}): TeachersForQuery {
  const asked = teachersFor(child);
  const isPlain = Object.keys(asked).length === 0;
  return {
    ...routeQuery(call, studentRoutes.teacherOptions, asked),
    ...(isPlain ? { staleTime: KEPT_MS } : {}),
  };
}
