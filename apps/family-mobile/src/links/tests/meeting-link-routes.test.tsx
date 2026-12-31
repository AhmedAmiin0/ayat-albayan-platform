import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { QueryClientProvider } from '@tanstack/react-query';
import { router as appRouter, Stack, useLocalSearchParams } from 'expo-router';
import { Linking } from 'react-native';
import { AppText, palette, queryClient, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { student } from '@/portal/portal.fixtures';
import JoinLink from '../../../app/link/join/[id]';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
let mockGate = 'guardian';
let mockInApp = true;
let mockRunning = false;
jest.mock('@ab/mobile-kit', () => ({
  ...jest.requireActual('@ab/mobile-kit'),
  useRootGate: () => mockGate,
}));
jest.mock('@/room', () => ({
  ...jest.requireActual('@/room'),
  roomsInAppNow: async () => mockInApp,
}));
jest.mock('@ab/mobile-kit/room', () => ({
  ...jest.requireActual('@ab/mobile-kit/room'),
  backToRunningRoom: () => mockRunning,
}));

const TOKEN = 'Ab_-012345678901234567890123456789012345678';
const M = '33333333-3333-4333-8333-333333333333';
const S = '11111111-1111-4111-8111-111111111111';
const OTHER = '55555555-5555-4555-8555-555555555555';
const PAGE = `https://app.ayatalbayan.com/m/${TOKEN}`;
const openURL = jest.spyOn(Linking, 'openURL');

function MeetingStub() {
  const { id, student: child } = useLocalSearchParams();
  return <AppText>{`meeting ${String(id)} of ${String(child)}`}</AppText>;
}
const Layout = () => (
  <QueryClientProvider client={queryClient}>
    <Stack />
  </QueryClientProvider>
);
const routes = {
  _layout: Layout,
  index: () => <AppText>home</AppText>,
  login: () => <AppText>sign-in</AppText>,
  'meeting/[id]': MeetingStub,
  'link/join/[id]': JoinLink,
};
type Home = () => Promise<unknown>;
const homeOf =
  (...ids: string[]): Home =>
  async () => ({ kind: 'guardian', students: ids.map((id) => student({ id })), renew_url: null });

const open = (home: Home = homeOf(S), s = S) => {
  mockApi.onRead(async ({ path }) => (path === '/portal/me' ? home() : {}));
  return renderRouter(routes, { initialUrl: `/link/join/${TOKEN}?m=${M}&s=${s}` });
};
const inBrowser = async (behind = 'home') => {
  await waitFor(() => expect(openURL.mock.calls).toEqual([[PAGE]]));
  expect(await screen.findByText(behind)).toBeTruthy();
};

beforeEach(() => {
  jest.clearAllMocks();
  queryClient.clear();
  [mockGate, mockInApp, mockRunning] = ['guardian', true, false];
  openURL.mockResolvedValue(true);
});

test('cold, one child: the meeting’s room, with home beneath it', async () => {
  await open();
  expect(await screen.findByText(`meeting ${M} of ${S}`)).toBeTruthy();
  await act(async () => appRouter.back());
  expect(await screen.findByText('home')).toBeTruthy();
  expect(openURL).not.toHaveBeenCalled();
});

test('several children: the one the link names', async () => {
  await open(homeOf(OTHER, S));
  expect(await screen.findByText(`meeting ${M} of ${S}`)).toBeTruthy();
});

test.each<[string, Home, boolean]>([
  ['another family’s student', homeOf(OTHER), true],
  ['rooms not in the app', homeOf(S), false],
  ['a read that failed', async () => Promise.reject(new TypeError('Network failed')), true],
])('%s: the browser, no room', async (_case, home, inApp) => {
  mockInApp = inApp;
  await open(home);
  await inBrowser();
});

test('signed out: the browser at once, with no sign-in and nothing read', async () => {
  mockGate = 'out';
  const home = jest.fn(homeOf(S));
  await open(home);
  await inBrowser('sign-in');
  expect(home).not.toHaveBeenCalled();
  expect(screen.queryByText(t.familyApp.signIn.withPassword)).toBeNull();
});

test('a room is running: back to it, nothing else opens', async () => {
  mockRunning = true;
  const home = jest.fn(homeOf(S));
  await open(home);
  await act(async () => jest.advanceTimersByTimeAsync(5_000));
  expect([home, openURL].map((f) => f.mock.calls.length)).toEqual([0, 0]);
  expect(screen.queryByText(`meeting ${M} of ${S}`)).toBeNull();
});

test('while it is not known who is signed in, nothing opens: it says so, with a way home', async () => {
  mockGate = 'booting';
  await open();
  const opening = screen.getByText(t.appLinks.openingMeeting);
  expect(opening).toHaveStyle({ color: palette.light.ink2 });
  expect(screen.getByRole('button', { name: t.appLinks.home })).toBeTruthy();
  expect(openURL).not.toHaveBeenCalled();
});

test('left for home while it was decided: nothing opens later', async () => {
  let answer: (home: unknown) => void = () => undefined;
  await open(async () => new Promise((resolve) => (answer = resolve)));
  await fireEvent.press(await screen.findByRole('button', { name: t.appLinks.home }));
  await act(async () => answer(await homeOf(S)()));
  expect(await screen.findByText('home')).toBeTruthy();
  expect(screen.queryByText(`meeting ${M} of ${S}`)).toBeNull();
  expect(openURL).not.toHaveBeenCalled();
});

test('followed twice: one meeting screen, home under it', async () => {
  await open();
  await screen.findByText(`meeting ${M} of ${S}`);
  await act(async () => appRouter.push(`/link/join/${TOKEN}?m=${M}&s=${S}`));
  await act(async () => jest.advanceTimersByTimeAsync(100));
  expect(await screen.findByText(`meeting ${M} of ${S}`)).toBeTruthy();
  await act(async () => appRouter.back());
  expect(await screen.findByText('home')).toBeTruthy();
});

test('no browser either: the invalid-link screen, with its ways on', async () => {
  mockInApp = false;
  openURL.mockRejectedValue(new Error('no browser'));
  await open();
  expect(await screen.findByText(t.appLinks.notOpenedBody)).toBeTruthy();
});
