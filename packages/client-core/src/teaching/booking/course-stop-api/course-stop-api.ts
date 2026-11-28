import { courseStopRoutes as routes } from '@ab/shared';
import { type Call } from '../../../core/http';
import type { CourseStopCalls } from './course-stop-api.types';

/** The stop sheet's preview and the stop on one api client; answers parsed strictly. */
export function courseStopCalls(call: Call): CourseStopCalls {
  return {
    preview: (id, query) => call({ route: routes.preview, params: { id }, query }),
    stop: (studentId, body) => call({ route: routes.stop, params: { id: studentId }, body }),
  };
}
