import { lessonListRoutes } from '@ab/schedule';
import type { Call } from '../../../core/http';
import type { LessonListCalls } from './list-calls.types';

/** The admin week, day, overview and month reads; answers parsed strictly. */
export function lessonListCalls(call: Call): LessonListCalls {
  return {
    list: (window) => call({ route: lessonListRoutes.list, query: window }),
    day: (day) => call({ route: lessonListRoutes.day, query: day }),
    overview: (window) => call({ route: lessonListRoutes.overview, query: window }),
    month: (window) => call({ route: lessonListRoutes.month, query: window }),
  };
}
