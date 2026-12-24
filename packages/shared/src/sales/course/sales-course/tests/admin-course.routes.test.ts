import { describe, expect, it } from 'vitest';
import { adminCourseRoutes, salesCourseRoutes } from '../sales-course.routes';

describe('adminCourseRoutes: an admin books the days of a paid package', () => {
  it('serves the wizard view under the booking base to booking.write', () => {
    const { view } = adminCourseRoutes;
    expect(`${view.method} ${view.path}`).toBe('GET /booking/course');
    expect(view.permissions).toEqual(['booking.write']);
  });

  it('answers the same view and query as the assistant wizard', () => {
    expect(adminCourseRoutes.view.response).toBe(salesCourseRoutes.view.response);
    expect(adminCourseRoutes.view.query).toBe(salesCourseRoutes.view.query);
  });
});
