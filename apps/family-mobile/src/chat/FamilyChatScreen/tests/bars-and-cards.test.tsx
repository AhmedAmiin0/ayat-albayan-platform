import { ApiError } from '@ab/client-core';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { FamilyChatScreen } from '@/chat';
import {
  LESSON,
  ME,
  MESSAGES_PATH,
  RUNNING_PATH,
  STUDENT,
  WINDOW_PATH,
  cardRow,
  idle,
  pageOf,
  running,
} from './family-chat.fixtures';

const mockApi = mockCall();
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: '11111111-1111-4111-8111-111111111111' }),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const FILE = {
  ...{ type: 'lesson_resource', lesson_id: LESSON, kind: 'file' },
  resource_id: '44444444-4444-4444-8444-444444444444',
};
const show = async (reads: Record<string, unknown>) => {
  mockApi.onRead(async ({ path }) => {
    const base: Record<string, unknown> = {
      ...{ [RUNNING_PATH]: idle(), '/portal/me': ME },
      [WINDOW_PATH]: { next: null, server_now: idle().server_now },
      [`/portal/students/${STUDENT}/lessons/${LESSON}/resources`]: { items: [] },
      ...reads,
    };
    if (path === `/portal/students/${STUDENT}/lessons`) throw new ApiError(500, null);
    return base[path] ?? { enabled: false, peers: [] };
  });
  await renderWithQuery(<FamilyChatScreen />, freshQueryClient());
};
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

beforeEach(() => mockApi.reset());

test('a file that did not open, then a join that failed: the join’s words, and back', async () => {
  const FAILED = t.portal.app.lesson.joinFailed;
  await show({ [MESSAGES_PATH]: pageOf([cardRow(FILE)]), [RUNNING_PATH]: running() });
  await press(t.studentChannel.cards.open);
  expect(await screen.findByText(t.portal.fileFailed)).toBeTruthy();
  await press(t.lessonLive.join);
  expect(await screen.findByText(FAILED)).toBeTruthy();
  expect(screen.queryByText(t.portal.fileFailed)).toBeNull();
  await press(t.studentChannel.cards.open);
  expect(await screen.findByText(t.portal.fileFailed)).toBeTruthy();
  expect(screen.queryByText(FAILED)).toBeNull();
});
