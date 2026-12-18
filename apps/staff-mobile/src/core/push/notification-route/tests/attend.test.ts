import { routeIn, teacherRouteFor } from '@/core/push/notification-route/notification-route';
import { salesRouteFor } from '@/core/push/notification-route.roles';

// docs/76 §5: the ask and the rings open the teacher's Today, where the lesson's confirm and
// cancel are; any other tree (never sent there) its own home.
const KINDS = ['lesson_attend_ask', 'lesson_attend_ring'];

test.each(KINDS)('%s: the teacher’s Today; the admin’s Today; the sales today', (kind) => {
  const data = { kind, lessonId: '5a000000-0000-4000-8000-000000000002' };
  expect(teacherRouteFor(data)).toBe('/teacher/today');
  expect(routeIn('admin', data)).toBe('/');
  expect(salesRouteFor(data)).toBe('/sales/today');
});
