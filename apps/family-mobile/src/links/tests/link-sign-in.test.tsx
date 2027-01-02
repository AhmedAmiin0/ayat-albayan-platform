import { act, renderRouter, screen } from 'expo-router/testing-library';
import { router as appRouter } from 'expo-router';
import { AppText, queryClient, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { student } from '@/portal/portal.fixtures';
import Layout from '../../../app/_layout';
import Login from '../../../app/login';
import JoinLink from '../../../app/link/join/[id]';

// docs/72 Part 6: the sign-in a link asks for runs on the link's own screen, through the real gate,
// and leads on to the lesson, whatever zone the person lives in (jest's phone is in Riyadh).

type OnAuth = (event: string, session: { access_token: string } | null) => void;
const mockAuth = { emit: (() => undefined) as OnAuth };
const mockApi = mockCall();
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('@ab/mobile-kit/push/registerPush', () => ({
  registerPush: jest.fn(async () => undefined),
}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: (listener: OnAuth) => {
        mockAuth.emit = listener;
        return { data: { subscription: { unsubscribe: () => undefined } } };
      },
    },
  },
}));

const LESSON = '6f1c2b0e-8a4d-4c1e-9b7a-3d2e1f0a9b8c';
const routes = {
  _layout: Layout,
  login: Login,
  '(tabs)/index': () => <AppText>home</AppText>,
  'lesson/[id]': () => <AppText>the lesson</AppText>,
  'link/join/[id]': JoinLink,
};
const answers = (tz: string): Record<string, unknown> => ({
  '/auth/me': { id: 'g1', role: 'guardian', permissions: ['self.portal'], tz },
  '/portal/me': { kind: 'guardian', students: [student({ id: 's1' })], renew_url: null },
  '/auth/code/status': { available: true, staff: false },
});
const signIn = () => screen.findByText(t.familyApp.signIn.withPassword);

beforeEach(() => queryClient.clear());

test.each([
  ['the phone’s zone', 'Asia/Riyadh'],
  ['a zone of their own', 'Africa/Cairo'],
])('pressed while signed out, by a guardian in %s: the lesson', async (_whose, tz) => {
  mockApi.onRead(async ({ path }) => answers(tz)[path] ?? { lessons: [{ id: LESSON }] });
  const router = renderRouter(routes, { initialUrl: '/login' });
  await router;
  await act(async () => mockAuth.emit('INITIAL_SESSION', null));
  expect(await signIn()).toBeTruthy();
  await act(async () => appRouter.push(`/link/join/${LESSON}`));
  expect(await signIn()).toBeTruthy();
  await act(async () => mockAuth.emit('SIGNED_IN', { access_token: '' }));
  expect(await screen.findByText('the lesson')).toBeTruthy();
  expect(router.getPathname()).toBe(`/lesson/${LESSON}`);
});
