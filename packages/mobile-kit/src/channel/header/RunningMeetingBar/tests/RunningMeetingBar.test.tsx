import { joinTracker, roomHeld } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { RunningMeetingBar } from '../RunningMeetingBar';
import { RunningMeetingBarShowcase } from '../RunningMeetingBar.showcase';

const mockApi = mockCall();
jest.mock('../../../../lib/http/api', () => ({
  ...jest.requireActual('../../../../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
let mockFocused = true;
jest.mock('../../../../ui/connecting/use-screen-focus/use-screen-focus', () => ({
  useScreenFocused: () => mockFocused,
}));

const w = t.meetingLive;
const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const MEETING = 'c1111111-1111-4111-8111-111111111111';
const PATH = `/portal/students/${STUDENT}/meetings/running`;
const at = (time: string) => `2026-12-18T${time}:00.000Z`;
const answer = (now: string, over: object | null = {}) =>
  mockApi.answer('GET', PATH, {
    running: over && {
      ...{ id: MEETING, title: 'متابعة', starts_at: at('14:00'), planned_end_at: at('15:00') },
      ...{ opens_at: at('13:45'), closes_at: at('17:00') },
      ...over,
    },
    server_now: at(now),
  });
const draw = async (more: object = {}) => {
  const onJoin = jest.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const bar = () => (
    <QueryClientProvider client={client}>
      <RunningMeetingBar studentId={STUDENT} tz="Asia/Riyadh" onJoin={onJoin} {...more} />
    </QueryClientProvider>
  );
  const view = await render(bar());
  return { onJoin, again: async () => view.rerender(bar()), client };
};

beforeEach(() => {
  mockApi.reset();
  mockFocused = true;
  roomHeld.setState({ held: false });
});
afterEach(() => jest.useRealTimers());

test('an open meeting: it says open, names it, and join opens it', async () => {
  answer('14:10');
  const { onJoin } = await draw();
  expect(await screen.findByLabelText(`${w.open}، متابعة`)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: w.joinLabel }));
  expect(onJoin).toHaveBeenCalledWith(MEETING);
});

test('before the start it says when, in the viewer’s zone', async () => {
  answer('13:50');
  await draw();
  expect(await screen.findByText(/5:00|17:00|٥:٠٠/)).toBeOnTheScreen();
  expect(screen.queryByText(w.open)).toBeNull();
});

test('it appears at opens_at and leaves at closes_at by itself', async () => {
  jest.useFakeTimers();
  // The chat's socket is joined, so nothing is read meanwhile: the bar moves by the clock alone.
  const socket = joinTracker({ audience: 'portal', studentId: STUDENT });
  socket(true);
  answer('13:44', { closes_at: at('13:46') });
  await draw();
  await act(async () => jest.advanceTimersByTimeAsync(1_000));
  expect(screen.queryByTestId('running-meeting-bar')).toBeNull();
  await act(async () => jest.advanceTimersByTimeAsync(75_000));
  expect(screen.getByTestId('running-meeting-bar')).toBeOnTheScreen();
  await act(async () => jest.advanceTimersByTimeAsync(75_000));
  expect(screen.queryByTestId('running-meeting-bar')).toBeNull();
  socket(false);
});

test('over a room open on this phone there is no bar; it returns when the room closes', async () => {
  roomHeld.setState({ held: true });
  answer('14:10');
  const { client } = await draw();
  await act(async () => client.refetchQueries());
  expect(screen.queryByTestId('running-meeting-bar')).toBeNull();
  await act(async () => roomHeld.setState({ held: false }));
  expect(screen.getByTestId('running-meeting-bar')).toBeOnTheScreen();
});

test('back on screen it reads again: a meeting that ended meanwhile is gone', async () => {
  answer('14:10');
  const { again } = await draw();
  expect(await screen.findByTestId('running-meeting-bar')).toBeOnTheScreen();
  mockFocused = false;
  await again();
  answer('14:11', null);
  mockFocused = true;
  await again();
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
  expect(screen.queryByTestId('running-meeting-bar')).toBeNull();
});

test('a join on its way is busy; a refusal stays in words after the bar went', async () => {
  answer('14:10');
  await draw({ busy: true });
  expect(await screen.findByRole('button', { name: w.joining })).toBeBusy();
  answer('14:10', null);
  await draw({ error: t.classroom.error.meeting_ended });
  expect(screen.getByText(t.classroom.error.meeting_ended)).toBeOnTheScreen();
});

test('the showcase: open, early, busy, refused and an LTR row', async () => {
  await render(<RunningMeetingBarShowcase />);
  expect(screen.getAllByRole('button', { name: w.joinLabel })).toHaveLength(4);
  expect(screen.getAllByText(w.open)).toHaveLength(4);
});
