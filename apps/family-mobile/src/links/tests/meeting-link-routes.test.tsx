import { act, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { QueryClientProvider } from '@tanstack/react-query';
import { router as appRouter, Stack, useLocalSearchParams } from 'expo-router';
import { Linking } from 'react-native';
import { AppText, queryClient, t } from '@ab/mobile-kit';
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
const inBrowser = async () => {
  await waitFor(() => expect(openURL.mock.calls).toEqual([[PAGE]]));
  expect(await screen.findByText('home')).toBeTruthy();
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

test('another family’s student: the browser, no room', async () => {
  await open(homeOf(OTHER));
  await inBrowser();
});

test('signed out: the browser at once, with no sign-in and nothing read', async () => {
  mockGate = 'out';
  const home = jest.fn(homeOf(S));
  await open(home);
  await inBrowser();
  expect(home).not.toHaveBeenCalled();
  expect(screen.queryByText(t.familyApp.signIn.withPassword)).toBeNull();
});

test('rooms not in the app: the browser', async () => {
  mockInApp = false;
  await open();
  await inBrowser();
});

test('a read that failed: the browser', async () => {
  await open(async () => Promise.reject(new TypeError('Network request failed')));
  await inBrowser();
});

test('a room is running: back to it, nothing else opens', async () => {
  mockRunning = true;
  const home = jest.fn(homeOf(S));
  await open(home);
  await act(async () => jest.advanceTimersByTimeAsync(5_000));
  expect([home, openURL].map((f) => f.mock.calls.length)).toEqual([0, 0]);
  expect(screen.queryByText(`meeting ${M} of ${S}`)).toBeNull();
});

test('while it is not known who is signed in, nothing opens', async () => {
  mockGate = 'booting';
  await open();
  expect(openURL).not.toHaveBeenCalled();
});

test('no browser either: the invalid-link screen, with its ways on', async () => {
  mockInApp = false;
  openURL.mockRejectedValue(new Error('no browser'));
  await open();
  expect(await screen.findByRole('header', { name: t.appLinks.invalidTitle })).toBeTruthy();
});
