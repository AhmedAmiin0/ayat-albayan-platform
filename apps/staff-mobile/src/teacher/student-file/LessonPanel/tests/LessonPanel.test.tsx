import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { LessonPanel } from '@/teacher/student-file/LessonPanel';

const mockPush = jest.fn();
const mockApi = mockCall();
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  router: { push: (href: string) => mockPush(href), back: jest.fn() },
}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/classroom', () => ({ openRoom: jest.fn(), useRoomsInApp: () => true }));

const w = t.teacherLessonPanel;
const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const NOW = '2026-12-18T10:00:00.000Z';
const NEXT = {
  ...{ lesson_id: LESSON, state: 'early' },
  ...{ starts_at: '2026-12-18T14:00:00.000Z', ends_at: '2026-12-18T14:45:00.000Z' },
  ...{ opens_at: '2026-12-18T13:45:00.000Z', closes_at: '2026-12-18T14:45:00.000Z' },
};
const base = `/teachers/me/channels/${STUDENT}`;
const show = async (next: unknown) => {
  mockApi.answer('GET', `${base}/lesson-window`, { next, server_now: NOW });
  mockApi.answer('GET', `${base}/running-lesson`, { running: null, server_now: NOW });
  mockApi.answer('GET', `/teachers/me/lessons/${LESSON}/resources`, { items: [] });
  await renderWithQuery(<LessonPanel studentId={STUDENT} tz="Asia/Riyadh" />, freshQueryClient());
};

afterEach(() => mockApi.reset());

test('orders the next lesson, its actions, its materials, then the chat', async () => {
  await show(NEXT);
  expect(await screen.findByText(w.reschedule)).toBeOnTheScreen();
  const panel = screen.getByTestId('lesson-panel');
  expect(within(panel).getAllByText(/17:00|5:00/).length).toBeGreaterThan(0);
  expect(await screen.findByTestId('lesson-resources')).toBeOnTheScreen();
  const order = ['lesson-panel', 'lesson-resources', 'student-chat-link'];
  const flat = JSON.stringify(screen.toJSON());
  const at = order.map((id) => flat.indexOf(`"testID":"${id}"`));
  expect(at.every((x, i) => x >= 0 && (i === 0 || x > (at[i - 1] ?? 0)))).toBe(true);
});

test('«reschedule» opens the move form, «cancel» the cancel form with the package note', async () => {
  await show(NEXT);
  await fireEvent.press(await screen.findByText(w.reschedule));
  expect(screen.getByTestId('teacher-move-form')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText(w.cancel));
  expect(screen.getByText(t.teacherBoard.cancelHint)).toBeOnTheScreen();
});

test('no lesson ahead: says so, no actions or materials, the chat link opens the chat', async () => {
  await show(null);
  expect(await screen.findByText(w.noLesson)).toBeOnTheScreen();
  expect(screen.queryByText(w.reschedule)).toBeNull();
  expect(screen.queryByTestId('lesson-resources')).toBeNull();
  await fireEvent.press(screen.getByText(w.chat.open));
  expect(mockPush).toHaveBeenCalledWith(`/teacher/messages/${STUDENT}`);
});
