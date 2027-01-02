import { act, renderHook } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { queryWrapper } from '@ab/mobile-kit/testing';
import { createTestQueryClient } from '@/test/query';
import { useStudentPlaceForm } from '@/teaching/places/StudentPlaceActions/StudentPlaceForm/use-student-place-form';
import { jana, lesson, yusuf } from '@/today/testing/fixtures';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

test('picking somebody who is not on the lesson picks nobody', async () => {
  mockApi.onRead(async () => ({ students: [] }));
  const two = lesson({ id: 'l1', students: [yusuf, jana] });
  const props = { lesson: two, action: 'remove', onDone: jest.fn() } as const;
  const { result } = await renderHook(() => useStudentPlaceForm(props), {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  await act(async () => result.current.pickLeaving(jana.id));
  expect(result.current.place.student?.id).toBe(jana.id);
  await act(async () => result.current.pickLeaving('nobody'));
  expect(result.current.place.student).toBeNull();
});
