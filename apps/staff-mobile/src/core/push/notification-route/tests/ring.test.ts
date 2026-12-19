import { routeIn, teacherRouteFor } from '@/core/push/notification-route/notification-route';
import { assistantRouteFor, salesRouteFor } from '@/core/push/notification-route.roles';

// docs/76 §9: a ring from inside the lesson reaches the teacher or the family; a tap after the call
// screen is gone opens the teacher's Today, and any other tree (never sent there) its own home.
const data = {
  kind: 'lesson_ring_call',
  ringId: '5a000000-0000-4000-8000-000000000003',
  lessonId: '5a000000-0000-4000-8000-000000000002',
  studentId: '5a000000-0000-4000-8000-000000000001',
};

test('lesson_ring_call: the teacher’s Today; the admin’s Today; sales today; assistant lessons', () => {
  expect(teacherRouteFor(data)).toBe('/teacher/today');
  expect(routeIn('admin', data)).toBe('/');
  expect(salesRouteFor(data)).toBe('/sales/today');
  expect(assistantRouteFor(data)).toBe('/assistant/lessons');
});
