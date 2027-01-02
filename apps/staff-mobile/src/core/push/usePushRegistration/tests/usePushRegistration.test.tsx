import { renderHook } from '@testing-library/react-native';
import { registerPush, t } from '@ab/mobile-kit';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { useNotificationHandling } from '@/core/push/useNotificationHandling';
import { usePushRegistration } from '@/core/push/usePushRegistration/usePushRegistration';
import { mockCall } from '@ab/testing/mock-call';

jest.mock('@ab/mobile-kit/push/registerPush', () => ({
  registerPush: jest.fn(async () => undefined),
}));
jest.mock('@/core/push/useNotificationHandling/useNotificationHandling', () => ({
  useNotificationHandling: jest.fn(),
}));
const mockApi = mockCall();
mockApi.onRead(() => new Promise(() => undefined));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

async function mount(permissions?: string[], tree?: 'admin' | 'teacher') {
  const client = createTestQueryClient();
  if (permissions) client.setQueryData(['auth', 'me'], { role: 'teacher', permissions });
  return renderHook(() => usePushRegistration(tree), { wrapper: queryWrapper(client) });
}

beforeEach(() => jest.clearAllMocks());

test('registers once per mount of the tree, not on every render', async () => {
  const { rerender } = await mount();
  await rerender({});
  expect(registerPush).toHaveBeenCalledTimes(1);
});

test('the same mount handles what pushes do (foreground, taps) for its tree', async () => {
  await mount(undefined, 'teacher');
  expect(useNotificationHandling).toHaveBeenCalledWith('teacher');
});

test('registration needs notifications.push', async () => {
  await mount(['lessons.read']);
  expect(registerPush).not.toHaveBeenCalled();
  await mount(['notifications.push']);
  expect(registerPush).toHaveBeenCalledTimes(1);
  expect(registerPush).toHaveBeenCalledWith({
    rationale: t.mobile.pushRationale,
    channel: t.mobile.pushChannel,
  });
});
