import { act, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { queryClient, t } from '@ab/mobile-kit';
import Layout from '../../../../app/_layout';
import Login from '../../../../app/login';
import { mockCall } from '@ab/testing/mock-call';

// The startup is interactive once the first screen is whole (useFamilyStack `ready`): signed out,
// that waits for the sign-in codes, so the marker must not mount before they are known.

const mockApi = mockCall();
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/auth/use-auth-gate', () => ({ useAuthGate: () => 'out' }));
jest.mock('expo-screen-capture', () => ({
  preventScreenCaptureAsync: jest.fn(async () => undefined),
  allowScreenCaptureAsync: jest.fn(async () => undefined),
  enableAppSwitcherProtectionAsync: jest.fn(async () => undefined),
  disableAppSwitcherProtectionAsync: jest.fn(async () => undefined),
}));
const capture = jest.requireMock<Record<string, jest.Mock>>('expo-screen-capture');

const MARKER = 'observe-interactive';

/** Opens signed out with GET /auth/code/status held until the returned release is called. */
function openWithHeldCodes() {
  const codes = Promise.withResolvers<unknown>();
  mockApi.onRead(async ({ path }) => (path === '/auth/code/status' ? codes.promise : {}));
  const routes = { _layout: Layout, login: Login, index: () => null };
  const release = () => codes.resolve({ available: true, staff: false });
  return { router: renderRouter(routes, { initialUrl: '/login' }), release };
}

beforeEach(() => queryClient.clear());

test('no interactive mark while the first screen is not ready', async () => {
  const { router } = openWithHeldCodes();
  await router;
  expect(screen.queryByTestId(MARKER)).toBeNull();
  expect(screen.queryByText(t.familyApp.signIn.withPassword)).toBeNull();
});

test('the mark comes once with the whole sign-in screen', async () => {
  const { router, release } = openWithHeldCodes();
  await router;
  await act(async () => release());
  expect(await screen.findByText(t.familyApp.signIn.withPassword)).toBeTruthy();
  expect(screen.getAllByTestId(MARKER)).toHaveLength(1);
});

test('capture is blocked from launch, before the first screen is ready and signed out', async () => {
  const { router } = openWithHeldCodes();
  await router;
  await waitFor(() => expect(capture.preventScreenCaptureAsync).toHaveBeenCalled());
  expect(capture.allowScreenCaptureAsync).not.toHaveBeenCalled();
});
