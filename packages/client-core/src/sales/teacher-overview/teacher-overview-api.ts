import { salesTeacherOverviewRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import type { TeacherOverviewCalls } from './teacher-overview-api.types';

/** One teacher's weekly slots and last 30 days for a salesperson, on one api client. */
export function teacherOverviewCalls(call: Call): TeacherOverviewCalls {
  return {
    overview: (id) => call({ route: salesTeacherOverviewRoutes.overview, params: { id } }),
  };
}
