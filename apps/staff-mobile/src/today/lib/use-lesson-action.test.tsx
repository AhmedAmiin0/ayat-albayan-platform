import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { useLessonAction } from './use-lesson-action';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const AT = '2026-11-04T14:00:00.000Z';

test.each([
  ['names who to take off first', { student: 'ليان', startsAt: AT }, 'ليان'],
  ['without a name', {}, t.booking.error.course_unattributed],
])('a lesson and all after it refused %s', async (_, tie, line) => {
  mockApi.onWrite(async () => {
    throw new ApiError(409, { code: 'course_unattributed', ...tie });
  });
  const wrapper = queryWrapper(createTestQueryClient());
  const { result } = await renderHook(() => useLessonAction(), { wrapper });
  await act(async () => result.current.cancel('l1', { scope: 'rule', by: 'admin', reason: 'سفر' }));
  await waitFor(() => expect(result.current.errorFor('l1')).toContain(line));
});

test('the words of another write stay twenty seconds, and give way to a change that lands', async () => {
  jest.useFakeTimers();
  mockApi.onWrite(async () => []);
  const wrapper = queryWrapper(createTestQueryClient());
  const { result } = await renderHook(() => useLessonAction(), { wrapper });
  expect(result.current.notice).toBeUndefined();
  await act(async () => result.current.say('phone them'));
  await act(async () => jest.advanceTimersByTime(19_000));
  expect(result.current.notice).toBe('phone them');
  await act(async () => result.current.confirm('l1'));
  await waitFor(() => expect(result.current.notice).toBe(t.lessons.confirmed));
  await act(async () => jest.advanceTimersByTime(5000));
  expect(result.current.notice).toBeUndefined();
  jest.useRealTimers();
});
