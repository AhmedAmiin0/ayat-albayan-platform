import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { router as appRouter } from 'expo-router';
import { Linking } from 'react-native';
import { AppText, queryClient, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import Layout from '../../../app/_layout';
import Login from '../../../app/login';
import JoinLink from '../../../app/link/join/[id]';

// A meeting link on the app's real stack, whose guard takes the tabs away from a signed-out phone.

const mockApi = mockCall();
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/auth/use-auth-gate', () => ({ useAuthGate: () => 'out' }));

const TOKEN = 'Ab_-012345678901234567890123456789012345678';
const LINK = `/link/join/${TOKEN}?m=33333333-3333-4333-8333-333333333333&s=11111111-1111-4111-8111-111111111111`;
const openURL = jest.spyOn(Linking, 'openURL');
const routes = {
  _layout: Layout,
  login: Login,
  '(tabs)/index': () => <AppText>home</AppText>,
  'link/join/[id]': JoinLink,
};
const openCold = () => {
  mockApi.onRead(async ({ path }) =>
    path === '/auth/code/status' ? { available: true, staff: false } : {},
  );
  return renderRouter(routes, { initialUrl: LINK });
};
const onSignIn = async () => {
  expect(await screen.findByText(t.familyApp.signIn.withPassword)).toBeTruthy();
  expect(screen.queryByText(t.appLinks.openingMeeting)).toBeNull();
};

beforeEach(() => {
  jest.clearAllMocks();
  queryClient.clear();
  openURL.mockResolvedValue(true);
});

test('signed out and cold: the browser opens and the sign-in is what stays behind', async () => {
  await openCold();
  await waitFor(() => expect(openURL).toHaveBeenCalledTimes(1));
  await onSignIn();
});

test('the same link tapped again opens the browser again', async () => {
  await openCold();
  await onSignIn();
  await act(async () => appRouter.push(LINK));
  await waitFor(() => expect(openURL).toHaveBeenCalledTimes(2));
  await onSignIn();
});

test('while the browser is still opening, the home button leaves for the sign-in', async () => {
  openURL.mockReturnValue(new Promise(() => undefined));
  await openCold();
  await fireEvent.press(await screen.findByRole('button', { name: t.appLinks.home }));
  await onSignIn();
});

test('no browser opened: the invalid screen’s home button leaves for the sign-in too', async () => {
  openURL.mockRejectedValue(new Error('no browser'));
  await openCold();
  await fireEvent.press(await screen.findByRole('button', { name: t.appLinks.home }));
  expect(await screen.findByText(t.familyApp.signIn.withPassword)).toBeTruthy();
  expect(screen.queryByText(t.appLinks.notOpenedBody)).toBeNull();
});
