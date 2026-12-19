import { routeIn, teacherRouteFor } from '@/core/push/notification-route/notification-route';
import { salesRouteFor } from '@/core/push/notification-route.roles';

// docs/79 §2: a ring to join, or its missed notice, opens the lesson's room.
const KINDS = ['lesson_call', 'lesson_call_missed'];
const LESSON = '5a000000-0000-4000-8000-000000000002';

test.each(KINDS)('%s: the teacher and the admin open the lesson room', (kind) => {
  const data = { kind, lessonId: LESSON };
  expect(teacherRouteFor(data)).toBe(`/room/lesson/${LESSON}`);
  expect(routeIn('admin', data)).toBe(`/room/lesson/${LESSON}`);
  expect(salesRouteFor(data)).toBe('/sales/today');
});

test.each(KINDS)('%s without a lesson id falls back to Today', (kind) => {
  expect(teacherRouteFor({ kind, lessonId: 'x' })).toBe('/teacher/today');
});
