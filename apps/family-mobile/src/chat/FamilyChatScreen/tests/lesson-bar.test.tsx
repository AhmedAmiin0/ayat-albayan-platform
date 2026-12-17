import { counted } from '@ab/core';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { openAlert } from '@/nav';
import { FamilyChatScreen } from '@/chat';
import { mockCall } from '@ab/testing/mock-call';
import {
  LESSON,
  ME,
  MESSAGES_PATH,
  RUNNING_PATH,
  STUDENT,
  WINDOW_PATH,
  idle,
  pageOf,
  running,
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
jest.mock('@/nav', () => ({ openAlert: jest.fn() }));

const W = t.lessonLive;
const show = (reads: { running?: object; window?: object }) => {
  const answers: Record<string, unknown> = {
    [RUNNING_PATH]: reads.running ?? idle(),
    [WINDOW_PATH]: reads.window ?? windowIn(120),
    [MESSAGES_PATH]: pageOf(),
    '/portal/me': ME,
  };
  mockApi.onRead(async ({ path }) => answers[path] ?? { enabled: false, peers: [] });
  return renderWithQuery(<FamilyChatScreen />, freshQueryClient());
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('before the window: the kit’s call button, disabled, the next lesson’s time as its hint', async () => {
  await show({});
  const hint = new RegExp(`^${W.call.nextLesson.replace('{time}', '')}`);
  expect(await screen.findByText(hint)).toBeTruthy();
  const button = screen.getByRole('button', { name: W.call.call });
  expect(button).toBeDisabled();
  expect(button.props.accessibilityHint).toMatch(hint);
  await fireEvent.press(button);
  expect(openAlert).not.toHaveBeenCalled();
});

test('inside the window: the call goes into the lesson the way its push does', async () => {
  await show({ window: windowIn(5) });
  await screen.findByText(new RegExp(`^${W.call.openUntil.replace('{time}', '')}`));
  await fireEvent.press(screen.getByRole('button', { name: W.call.call }));
  expect(openAlert).toHaveBeenCalledWith({ screen: 'live', studentId: STUDENT, lessonId: LESSON });
});

test('a running lesson: the kit’s banner, its minutes, and «انضم» into the lesson', async () => {
  await show({ running: running() });
  expect(await screen.findByText(counted(W.elapsed, 12), { exact: false })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: W.join }));
  expect(openAlert).toHaveBeenCalledWith({ screen: 'live', studentId: STUDENT, lessonId: LESSON });
});

test('already inside: «عودة إلى الحلقة»', async () => {
  await show({ running: running({ inside: true }) });
  expect(await screen.findByRole('button', { name: W.back })).toBeTruthy();
});
