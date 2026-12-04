import { maryam, SUN_17, THU_18 } from '@/booking/testing/fixtures';
import { courseRequest } from '@/sales-course/lib/course-body';
import { courseView } from '@/sales-course/testing/fixtures';
import { confirmState } from '@/sales-course/components/course-confirm.helpers';

const REQ = '99999999-9999-4999-8999-999999999999';
const view = courseView();
const picks = [SUN_17, THU_18];
const body = courseRequest({ view, teacherId: maryam.id, picks, requestId: REQ });
const clean = { isSuccess: true, data: { conflicts: [] } };

test('confirmState: ready with the plan’s days and a clean check; the course end is known', () => {
  expect(confirmState({ view, body, picks, check: clean })).toEqual({
    total: 8,
    ends: '2026-10-29',
    ready: true,
  });
});

test('confirmState: not ready on a clash, a pending check, too few days or no body', () => {
  const clash = { isSuccess: true, data: { conflicts: [{}] } };
  expect(confirmState({ view, body, picks, check: clash }).ready).toBe(false);
  expect(confirmState({ view, body, picks, check: { isSuccess: false } }).ready).toBe(false);
  expect(confirmState({ view, body, picks: [SUN_17], check: clean }).ready).toBe(false);
  expect(confirmState({ view, body: null, picks, check: clean })).toEqual({
    total: 8,
    ends: null,
    ready: false,
  });
});

test('confirmState: no subscription counts no lessons', () => {
  const none = courseView({ subscription: null });
  expect(confirmState({ view: none, body: null, picks, check: clean }).total).toBe(0);
});
