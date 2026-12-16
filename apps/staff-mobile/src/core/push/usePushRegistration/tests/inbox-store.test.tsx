import { renderHook } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';
import { queryWrapper, teacherPagesClient } from '@/test/query';
import { usePushRegistration } from '@/core/push/usePushRegistration/usePushRegistration';
import { useInboxStore } from '@/inbox/thread/local/use-stored';
import { mockCall } from '@ab/testing/mock-call';

jest.mock('@ab/mobile-kit/push/registerPush', () => ({
  registerPush: jest.fn(async () => undefined),
}));
jest.mock('@/core/push/useNotificationHandling/useNotificationHandling', () => ({
  useNotificationHandling: jest.fn(),
}));
jest.mock('@/inbox/thread/local/use-stored', () => ({
  ...jest.requireActual('@/inbox/thread/local/use-stored'),
  useInboxStore: jest.fn(),
}));
const mockApi = mockCall();
mockApi.onRead(() => new Promise(() => undefined));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const WHATSAPP = { teacher_student_chat_mode: 'whatsapp' } as const;
const APP = { teacher_student_chat_mode: 'app' } as const;

const mount = (tree: 'admin' | 'teacher', client: QueryClient) =>
  renderHook(() => usePushRegistration(tree), { wrapper: queryWrapper(client) });

const storeOn = () => jest.mocked(useInboxStore).mock.lastCall?.[0];

beforeEach(() => jest.clearAllMocks());

test('a teacher in app mode never syncs the phone store (no WhatsApp chats to keep)', async () => {
  await mount('teacher', teacherPagesClient(true, APP));
  expect(storeOn()).toBe(false);
});

test('a teacher in WhatsApp mode keeps the phone store', async () => {
  await mount('teacher', teacherPagesClient(false, WHATSAPP));
  expect(storeOn()).toBe(true);
});

test('the admin tree keeps the store whatever the teacher chat mode', async () => {
  await mount('admin', teacherPagesClient(true, APP));
  expect(storeOn()).toBe(true);
});
