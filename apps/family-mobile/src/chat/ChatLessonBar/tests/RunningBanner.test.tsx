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
  running,
  windowIn,
} from './chat-lesson-bar.fixtures';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/nav', () => ({ openAlert: jest.fn() }));

const L = t.portal.lessonLive;
const show = (read: object) => {
  mockApi.answer('GET', RUNNING_PATH, read);
  mockApi.answer('GET', WINDOW_PATH, windowIn(120));
  return renderWithQuery(<ChatLessonBar studentId={STUDENT} />, freshQueryClient());
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('«الحلقة جارية الآن», its elapsed minutes and its end, and «انضم» into the lesson', async () => {
  await show(running());
  expect(await screen.findByLabelText(t.portal.now)).toBeTruthy();
  const timer = screen.getByRole('timer');
  expect(timer).toHaveTextContent(new RegExp(t.portal.app.live.since.other.replace('{n}', '12')));
  expect(timer).toHaveTextContent(new RegExp(L.endsAt.replace('{time}', '')));
  await fireEvent.press(screen.getByRole('button', { name: L.join }));
  expect(openAlert).toHaveBeenCalledWith({ screen: 'live', studentId: STUDENT, lessonId: LESSON });
});

test('already inside: «عودة إلى الحلقة»', async () => {
  await show(running({ inside: true }));
  expect(await screen.findByRole('button', { name: L.back })).toBeTruthy();
});

test('nothing running: no banner, the call button instead', async () => {
  await show(idle());
  expect(await screen.findByRole('button', { name: /الحلقة القادمة/ })).toBeTruthy();
  expect(screen.queryByLabelText(t.portal.now)).toBeNull();
});
