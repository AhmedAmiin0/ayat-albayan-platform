import { adminCourseRoutes, salesCourseRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { AdminCourseCalls, SalesCourseCalls } from './sales-course-api.types';

/** The assistant's course of a package she sold, on one api client; answers parsed strictly. */
export function salesCourseCalls(call: Call): SalesCourseCalls {
  return {
    view: (studentId) => call({ route: salesCourseRoutes.view, query: { studentId } }),
    check: (body) => call({ route: salesCourseRoutes.check, body }),
    draft: (body) => call({ route: salesCourseRoutes.draft, body }),
    change: (body) => call({ route: salesCourseRoutes.change, body }),
  };
}

/** The same wizard view for staff who book (booking.write): any student, booked at once. */
export function adminCourseCalls(call: Call): AdminCourseCalls {
  return { view: (studentId) => call({ route: adminCourseRoutes.view, query: { studentId } }) };
}
