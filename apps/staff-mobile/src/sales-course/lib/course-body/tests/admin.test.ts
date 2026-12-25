import { bookingRequestSchema } from '@ab/shared';
import { maryam, SUN_17, THU_18 } from '@/booking/testing/fixtures';
import { courseView, SUB_ID } from '@/sales-course/testing/fixtures';
import { courseBlock, courseRequest } from '@/sales-course/lib/course-body/course-body';

const REQ = '99999999-9999-4999-8999-999999999999';
const custom = courseView({
  subscription: {
    id: SUB_ID,
    package: null,
    duration: 60,
    lessons_total: 10,
    starts_on: '2026-10-04',
  },
  perWeek: null,
});
const input = { view: courseView(), teacherId: maryam.id, picks: [THU_18, SUN_17], requestId: REQ };

test('an admin books a custom count (no days a week known): nothing blocks it', () => {
  expect(courseBlock(custom, 'admin')).toBeNull();
  expect(courseBlock(custom, 'sales')).toBe('custom_count_admin');
});

test('an admin still sees the API’s refusals and a missing package', () => {
  expect(courseBlock(courseView({ blocked: 'course_exists' }), 'admin')).toBe('course_exists');
  const none = courseView({ subscription: null, perWeek: null });
  expect(courseBlock(none, 'admin')).toBe('subscription_required');
});

test('an admin body names the package it books, so the server waives the invoice', () => {
  const body = courseRequest({ ...input, linked: true });
  expect(body).toMatchObject({ subscriptionId: SUB_ID, kind: 'package' });
  expect(body).not.toHaveProperty('invoice');
  expect(bookingRequestSchema.safeParse(body).success).toBe(true);
  expect(courseRequest(input)).not.toHaveProperty('subscriptionId');
});

test('the outside-hours flag is sent only once confirmed', () => {
  expect(courseRequest({ ...input, linked: true, outside: true })).toMatchObject({
    outsideHours: true,
  });
  expect(courseRequest({ ...input, linked: true })).not.toHaveProperty('outsideHours');
});
