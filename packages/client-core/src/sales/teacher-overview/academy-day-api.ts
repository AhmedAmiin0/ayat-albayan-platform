import { salesAcademyDayRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import type { SalesAcademyDayCalls } from './academy-day-api.types';

/** The academy day and its running lessons for a salesperson, on one api client. */
export function salesAcademyDayCalls(call: Call): SalesAcademyDayCalls {
  return {
    day: (query) => call({ route: salesAcademyDayRoutes.day, query }),
    range: (query) => call({ route: salesAcademyDayRoutes.range, query }),
    live: () => call({ route: salesAcademyDayRoutes.live }),
  };
}
