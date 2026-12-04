import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import {
  failureView,
  shownRefusal,
  transferAction,
} from '@/sales-course/screens/CourseScreen/course-screen.helpers';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));

test('transferAction: needs both the phone and the subscription', () => {
  expect(transferAction('/sales', { phone: '+966500000000' })).toBeUndefined();
  expect(transferAction('/sales', { subscriptionId: 'sub-1' })).toBeUndefined();
});

test('transferAction: opens the transfer step inside the tree', () => {
  transferAction('/sales', { phone: '+966500000000', subscriptionId: 'sub-1' })?.();
  expect(router.replace).toHaveBeenCalledWith({
    pathname: '/sales/inbox/sales-transfer',
    params: { phone: '+966500000000', subscriptionId: 'sub-1' },
  });
});

test('shownRefusal: course_exists hides only when the change action shows', () => {
  expect(shownRefusal(true, 'course_exists')).toBeNull();
  expect(shownRefusal(false, 'course_exists')).toBe('course_exists');
  expect(shownRefusal(true, null)).toBeNull();
});

test('failureView: a coded error refuses; an invoice or plain error retries with its text', () => {
  expect(failureView({ kind: 'error', text: 'x' }, true)).toEqual({ refusal: true, text: 'x' });
  expect(failureView({ kind: 'error', text: 'x' }, false)).toEqual({ refusal: false, text: 'x' });
  expect(failureView({ kind: 'invoice', text: 'y' }, true)).toEqual({ refusal: false, text: 'y' });
});

test('failureView: a failure without text retries with the common error', () => {
  const failure = { kind: 'conflict' as const, lines: ['a'] };
  expect(failureView(failure, false)).toEqual({ refusal: false, text: t.common.error });
});
