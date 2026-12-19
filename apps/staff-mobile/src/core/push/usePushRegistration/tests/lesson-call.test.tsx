import { renderHook } from '@testing-library/react-native';
import { useFullScreenAsk, useLessonCallForeground } from '@ab/mobile-kit';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { staffCallLink } from '@/core/push/lesson-call';
import { usePushRegistration } from '@/core/push/usePushRegistration/usePushRegistration';

jest.mock('@ab/mobile-kit', () => ({
  ...jest.requireActual('@ab/mobile-kit'),
  registerPush: jest.fn(async () => undefined),
  useFullScreenAsk: jest.fn(),
  useLessonCallForeground: jest.fn(),
}));
jest.mock('@/core/push/useNotificationHandling/useNotificationHandling', () => ({
  useNotificationHandling: jest.fn(),
}));

// docs/79 §5: every signed-in tree rings a call push in the foreground and asks, once, for the
// Android 14+ full-screen permission.
test('each signed-in tree mounts the foreground call and the full-screen ask', async () => {
  const client = createTestQueryClient();
  await renderHook(() => usePushRegistration('teacher'), { wrapper: queryWrapper(client) });
  expect(useLessonCallForeground).toHaveBeenCalledWith(staffCallLink);
  expect(useFullScreenAsk).toHaveBeenCalled();
});
