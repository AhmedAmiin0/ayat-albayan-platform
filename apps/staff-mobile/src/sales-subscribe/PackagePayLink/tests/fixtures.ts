import type { SalesStudentSubscription } from '@ab/shared';

/** An unpaid package of the student's history (a uuid: the route validates it). */
export const unpaidSub = (
  patch: Partial<SalesStudentSubscription> = {},
): SalesStudentSubscription => ({
  id: '5b000000-0000-4000-8000-000000000009',
  package: '8',
  status: 'unpaid',
  starts_on: '2026-10-01',
  renews_on: null,
  ended_at: null,
  created_at: '2026-09-30T10:00:00.000Z',
  lessons_total: 8,
  lessons_used: 0,
  lessons_remaining: 8,
  ...patch,
});
