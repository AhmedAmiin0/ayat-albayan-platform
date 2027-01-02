import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { QueryClientProvider } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { AppText, queryClient, t } from '@ab/mobile-kit';
import { useRunningRoom } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import LessonLink from '../../../app/link/lesson/[id]';
import ReportLink from '../../../app/link/report/[id]';

// docs/72 Part 6: «home» on a link's screen is the room running on this phone, when one is.

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit', () => ({
  ...jest.requireActual('@ab/mobile-kit'),
  useRootGate: () => 'guardian',
}));

function RoomStub() {
  useRunningRoom(true);
  return <AppText>room</AppText>;
}
const Layout = () => (
  <QueryClientProvider client={queryClient}>
    <Stack />
  </QueryClientProvider>
);
const routes = {
  _layout: Layout,
  index: () => <AppText>home</AppText>,
  'meeting/[id]': RoomStub,
  'link/lesson/[id]': LessonLink,
  'link/report/[id]': ReportLink,
};

beforeEach(() => {
  queryClient.clear();
  mockApi.onRead(async () => ({ kind: 'guardian', students: [], renew_url: null }));
});

const LINKS = ['/link/lesson/not-a-lesson', '/link/report/not-a-report'] as const;
const pressHome = async () =>
  fireEvent.press(await screen.findByRole('button', { name: t.appLinks.home }));

test.each(LINKS)('%s over a running room: home is that room', async (link) => {
  const app = renderRouter(routes, { initialUrl: '/' });
  await app;
  await act(async () => router.push('/meeting/1'));
  await act(async () => router.push(link));
  await pressHome();
  expect(app.getPathname()).toBe('/meeting/1');
  await act(async () => router.back());
  expect(app.getPathname()).toBe('/');
});

test.each(LINKS)('%s with no room: home is the tabs', async (link) => {
  const app = renderRouter(routes, { initialUrl: '/' });
  await app;
  await act(async () => router.push(link));
  await pressHome();
  expect(app.getPathname()).toBe('/');
});
