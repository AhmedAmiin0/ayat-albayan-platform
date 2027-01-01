import { lessonPlaceRoutes as routes } from '@ab/schedule';
import type { Call } from '../../../core/http';
import type { LessonPlaceCalls } from './place-calls.types';

export function lessonPlaceCalls(call: Call): LessonPlaceCalls {
  return {
    students: (params, signal) => call({ route: routes.students, params, signal }),
    preview: (params, query, signal) => call({ route: routes.preview, params, query, signal }),
    add: (params, body) => call({ route: routes.add, params, body }),
    remove: (params, body) => call({ route: routes.remove, params, body }),
  };
}
