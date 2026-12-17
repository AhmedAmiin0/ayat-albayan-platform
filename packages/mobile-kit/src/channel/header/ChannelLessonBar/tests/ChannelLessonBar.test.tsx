import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '../../../../lib/i18n/i18n';
import { ChannelLessonBar } from '../ChannelLessonBar';

const mockApi = mockCall();
jest.mock('../../../../lib/http/api', () => ({
  ...jest.requireActual('../../../../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const NOW = '2026-12-18T14:10:00.000Z';
const WINDOW = {
  next: {
    lesson_id: LESSON,
    starts_at: '2026-12-18T14:00:00.000Z',
    ends_at: '2026-12-18T14:45:00.000Z',
    opens_at: '2026-12-18T13:45:00.000Z',
    closes_at: '2026-12-18T14:45:00.000Z',
    state: 'open',
  },
  server_now: NOW,
};
const RUNNING = {
  running: { lesson_id: LESSON, started_at: WINDOW.next.starts_at, ends_at: WINDOW.next.ends_at },
  server_now: NOW,
};
const base = `/teachers/me/channels/${STUDENT}`;
const answer = (running: unknown, window: unknown = WINDOW) => {
  mockApi.answer('GET', `${base}/running-lesson`, running);
  mockApi.answer('GET', `${base}/lesson-window`, window);
};
const LATE = '2026-12-18T14:46:00.000Z';
const draw = async (more: object = {}) => {
  const onJoin = jest.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(
    <QueryClientProvider client={client}>
      <ChannelLessonBar
        refs={{ audience: 'teacher', studentId: STUDENT }}
        tz="Asia/Riyadh"
        onJoin={onJoin}
        {...more}
      />
    </QueryClientProvider>,
  );
  return onJoin;
};

afterEach(() => mockApi.reset());

test('a live room pins the banner, whose join opens the lesson', async () => {
  answer({ ...RUNNING, running: { ...RUNNING.running, inside: false } });
  const onJoin = await draw();
  await fireEvent.press(await screen.findByText(t.lessonLive.join));
  expect(onJoin).toHaveBeenCalledWith(LESSON);
  expect(screen.queryByTestId('lesson-call')).toBeNull();
});

test('no live room: the call button of the lesson window instead', async () => {
  answer({ running: null, server_now: NOW });
  const onJoin = await draw();
  await screen.findByText(/17:45|5:45/);
  await fireEvent.press(screen.getByRole('button', { name: new RegExp(t.lessonLive.call.call) }));
  expect(onJoin).toHaveBeenCalledWith(LESSON);
  expect(screen.queryByTestId('running-lesson-banner')).toBeNull();
});

test('past ends_at, still listed: time is up and the join stays (the server decides)', async () => {
  const outside = { running: { ...RUNNING.running, inside: false }, server_now: LATE };
  answer(outside, { ...WINDOW, server_now: LATE });
  const onJoin = await draw();
  expect(await screen.findByLabelText(new RegExp(t.lessonLive.timeUp))).toBeOnTheScreen();
  await fireEvent.press(screen.getByText(t.lessonLive.join));
  expect(onJoin).toHaveBeenCalledWith(LESSON);
});

test('past ends_at inside the room: time is up, and the way back stays', async () => {
  const inside = { running: { ...RUNNING.running, inside: true }, server_now: LATE };
  answer(inside, { ...WINDOW, server_now: LATE });
  await draw();
  expect(await screen.findByLabelText(new RegExp(t.lessonLive.timeUp))).toBeOnTheScreen();
  expect(screen.getByText(t.lessonLive.back)).toBeOnTheScreen();
});

test('past ends_at with no live room listed: the call button says no lesson', async () => {
  answer({ running: null, server_now: LATE }, { ...WINDOW, server_now: LATE });
  await draw();
  expect(await screen.findByText(t.lessonLive.call.noLesson)).toBeOnTheScreen();
  expect(screen.queryByTestId('running-lesson-banner')).toBeNull();
});

test('a refused join reads under the bar', async () => {
  answer({ running: null, server_now: NOW });
  await draw({ error: t.lessonLive.outsideWindow });
  expect(await screen.findByText(t.lessonLive.outsideWindow)).toBeOnTheScreen();
});
