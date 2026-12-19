import { t } from '@ab/mobile-kit';
import { aRingState, freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react-native';
import { FamilyChatScreen } from '@/chat';
import {
  idle,
  LESSON,
  ME,
  MESSAGES_PATH,
  pageOf,
  RUNNING_PATH,
  STUDENT,
  WINDOW_PATH,
  windowIn,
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

const RING = `/portal/students/${STUDENT}/lessons/${LESSON}/ring`;

test("docs/79 §3: the chat's call has the ring to the teacher beside it in the window", async () => {
  const answers: Record<string, unknown> = {
    [RUNNING_PATH]: idle(),
    [WINDOW_PATH]: windowIn(5),
    [MESSAGES_PATH]: pageOf(),
    [RING]: aRingState().build(),
    '/portal/me': ME,
  };
  mockApi.onRead(async ({ path }) => answers[path] ?? { enabled: false, peers: [] });
  await renderWithQuery(<FamilyChatScreen />, freshQueryClient());
  const name = `${t.lessonCall.button.toTeacher}${t.common.listSeparator}${t.lessonCall.mobile.theTeacher}`;
  expect(await screen.findByRole('button', { name })).toBeTruthy();
  expect(screen.getByRole('button', { name: t.lessonLive.call.call })).toBeTruthy();
});
