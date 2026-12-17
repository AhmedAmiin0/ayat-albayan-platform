import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { openAlert } from '@/nav';
import { ChatLessonBar } from '@/chat/ChatLessonBar';
import { mockCall } from '@ab/testing/mock-call';
import {
  LESSON,
  RUNNING_PATH,
  STUDENT,
  WINDOW_PATH,
  idle,
  windowIn,
} from './chat-lesson-bar.fixtures';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/nav', () => ({ openAlert: jest.fn() }));

const L = t.portal.lessonLive;
const show = (window: object) => {
  mockApi.answer('GET', RUNNING_PATH, idle());
  mockApi.answer('GET', WINDOW_PATH, window);
  return renderWithQuery(<ChatLessonBar studentId={STUDENT} />, freshQueryClient());
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('before the window: disabled, with the next lesson’s time and when the way opens', async () => {
  await show(windowIn(120));
  const button = await screen.findByRole('button', { name: /^الحلقة القادمة / });
  expect(button).toBeDisabled();
  expect(screen.getByText(L.opensNote)).toBeTruthy();
  await fireEvent.press(button);
  expect(openAlert).not.toHaveBeenCalled();
});

test('inside the window: «ادخل الحلقة» into the lesson', async () => {
  await show(windowIn(5));
  await fireEvent.press(await screen.findByRole('button', { name: t.portal.join }));
  expect(openAlert).toHaveBeenCalledWith({ screen: 'live', studentId: STUDENT, lessonId: LESSON });
});

test('no lesson ahead: disabled, saying so', async () => {
  await show({ next: null, server_now: idle().server_now });
  expect(await screen.findByRole('button', { name: L.noLesson })).toBeDisabled();
  expect(screen.queryByText(L.opensNote)).toBeNull();
});
