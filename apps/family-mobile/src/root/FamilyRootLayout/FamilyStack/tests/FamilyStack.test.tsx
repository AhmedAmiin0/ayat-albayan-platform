import type * as React from 'react';
import { act, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { type GateStatus, queryClient, t } from '@ab/mobile-kit';
import Layout from '../../../../../app/_layout';
import Login from '../../../../../app/login';
import { mockCall } from '@ab/testing/mock-call';
import { realtime } from '@ab/testing/presence-realtime';

// The startup is interactive once the first screen is whole (useFamilyStack `ready`): signed out,
// that waits for the sign-in codes, so the marker must not mount before they are known.

const mockApi = mockCall();
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () =>
  jest.requireActual('@ab/testing/presence-realtime').realtime.module(),
);
const mockGate: { status: GateStatus; set: (status: GateStatus) => void } = {
  status: 'out',
  set: () => undefined,
};
jest.mock('@ab/mobile-kit/auth/use-auth-gate', () => {
  const { useState } = jest.requireActual<typeof React>('react');
  return {
    useAuthGate: () => {
      const [status, set] = useState(mockGate.status);
      mockGate.set = set;
      return status;
    },
  };
});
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

beforeEach(() => {
  mockGate.status = 'out';
  realtime.reset();
  queryClient.clear();
});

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

const ANSWERS: Readonly<Record<string, unknown>> = {
  '/auth/me': { id: 'g1', role: 'guardian', permissions: [] },
  '/presence/me': { enabled: true },
  '/portal/me': { kind: 'guardian', students: [] },
};

/** Opens signed in, on the family's own topic. */
async function openSignedIn() {
  mockGate.status = 'guardian';
  mockApi.onRead(({ path }) => ANSWERS[path] ?? {});
  const routes = { _layout: Layout, login: Login, index: () => null };
  await renderRouter(routes, { initialUrl: '/' });
  await waitFor(() => expect(realtime.isOpen('g1')).toBe(true));
}

test('signed in: the family shows online to its teacher while the app is open', async () => {
  await openSignedIn();
  await act(async () => realtime.joinAll());
  expect(realtime.tracked('g1')).toHaveLength(1);
});

test('signed out: the family is no longer shown online', async () => {
  await openSignedIn();
  await act(async () => mockGate.set('out'));
  expect(realtime.isOpen('g1')).toBe(false);
});
