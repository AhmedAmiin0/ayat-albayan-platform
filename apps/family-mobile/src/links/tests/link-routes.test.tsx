import { act, renderRouter, screen } from 'expo-router/testing-library';
import { useLocalSearchParams } from 'expo-router';
import { AppText, queryClient, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { student } from '@/portal/portal.fixtures';
import Layout from '../../../app/_layout';
import Login from '../../../app/login';
import JoinLink from '../../../app/link/join/[id]';
import LessonLink from '../../../app/link/lesson/[id]';

const mockApi = mockCall();
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => undefined) }));
jest.mock('@ab/mobile-kit/push/registerPush', () => ({
  registerPush: jest.fn(async () => undefined),
}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/auth/use-auth-gate', () => {
  const { useState } = jest.requireActual('react');
  const gate = { initial: 'out', set: (() => undefined) as (mockStatus: string) => void };
  return {
    mockGate: gate,
    useAuthGate: () => {
      const [status, set] = useState(gate.initial);
      gate.set = set;
      return status;
    },
  };
});
const { mockGate } = jest.requireMock<{
  mockGate: { initial: string; set: (status: string) => void };
}>('@ab/mobile-kit/auth/use-auth-gate');

const LESSON = '6f1c2b0e-8a4d-4c1e-9b7a-3d2e1f0a9b8c';
const sara = student({ id: 's1', name: 'سارة' });
const yusuf = student({ id: 's2', name: 'يوسف' });

function LessonStub() {
  const { id, student: child } = useLocalSearchParams();
  return <AppText>{`lesson ${String(id)} of ${String(child)}`}</AppText>;
}
const routes = {
  _layout: Layout,
  login: Login,
  '(tabs)/index': () => <AppText>home</AppText>,
  'lesson/[id]': LessonStub,
  'link/join/[id]': JoinLink,
  'link/lesson/[id]': LessonLink,
};

/** Opens `url` with /portal/me listing `students`; `lessonsOf` holds each child's lesson ids. */
function open(url: string, students = [sara], lessonsOf: Record<string, string[]> = {}) {
  mockApi.onRead(async ({ path }) => {
    const [, , , id = '', kind = ''] = path.split('?')[0]?.split('/') ?? [];
    const ids = lessonsOf[id] ?? [];
    const body: Record<string, unknown> = {
      '/auth/me': { id: 'g1', role: 'guardian', permissions: ['self.portal'] },
      '/portal/me': { kind: 'guardian', students, renew_url: null },
      '/auth/code/status': { available: true, staff: false },
    };
    const reads: Record<string, unknown> = {
      lessons: { lessons: ids.map((lessonId) => ({ id: lessonId })) },
      reports: { reports: [] },
    };
    return body[path] ?? reads[kind] ?? {};
  });
  return renderRouter(routes, { initialUrl: url });
}

beforeEach(() => {
  jest.clearAllMocks();
  queryClient.clear();
  mockGate.initial = 'guardian';
});

test('a join link forwards to the lesson screen of the only child', async () => {
  const router = open(`/link/join/${LESSON}`);
  await router;
  expect(await screen.findByText(`lesson ${LESSON} of s1`)).toBeTruthy();
  expect(router.getPathname()).toBe(`/lesson/${LESSON}`);
});

test('a lesson link in a family of two opens the child that holds the lesson', async () => {
  await open(`/link/lesson/${LESSON}`, [sara, yusuf], { s2: [LESSON] });
  expect(await screen.findByText(`lesson ${LESSON} of s2`)).toBeTruthy();
});

test('a malformed or foreign lesson link shows the invalid-link screen', async () => {
  await open('/link/lesson/not-a-lesson');
  expect(await screen.findByRole('header', { name: t.appLinks.invalidTitle })).toBeTruthy();
  queryClient.clear();
  await open(`/link/join/${LESSON}`, [sara, yusuf], { s1: [] });
  expect(await screen.findByRole('header', { name: t.appLinks.invalidTitle })).toBeTruthy();
});

test('signed out: the sign-in runs on the link, then the linked lesson opens', async () => {
  mockGate.initial = 'out';
  const router = open(`/link/join/${LESSON}`);
  await router;
  expect(await screen.findByText(t.familyApp.signIn.withPassword)).toBeTruthy();
  expect(router.getPathname()).toBe(`/link/join/${LESSON}`);
  await act(async () => mockGate.set('guardian'));
  expect(await screen.findByText(`lesson ${LESSON} of s1`)).toBeTruthy();
  expect(screen.queryByText(t.familyApp.signIn.withPassword)).toBeNull();
});
