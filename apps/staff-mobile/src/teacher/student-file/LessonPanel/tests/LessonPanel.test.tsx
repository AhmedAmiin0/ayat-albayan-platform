import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { NEXT, STUDENT, showPanel } from './lesson-panel.testing';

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
const show = (next: unknown) => showPanel(mockApi, { next });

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

test('from the start on the server clock, move and cancel are closed with the reason', async () => {
  await showPanel(mockApi, { next: NEXT, now: NEXT.starts_at });
  expect(await screen.findByText(w.startedHint)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: w.reschedule })).toBeDisabled();
  expect(screen.getByRole('button', { name: w.cancel })).toBeDisabled();
});
