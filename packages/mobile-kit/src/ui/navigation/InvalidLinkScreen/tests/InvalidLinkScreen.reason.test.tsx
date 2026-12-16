import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { openBrowserAsync } from 'expo-web-browser';
import { t } from '../../../../lib/i18n/i18n';
import { InvalidLinkScreen } from '../InvalidLinkScreen';

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => undefined),
  WebBrowserResultType: { OPENED: 'opened' },
}));

const L = t.appLinks;
const LINK = 'https://api.ayatalbayan.com/join/6f1c2b0e-8a4d-4c1e-9b7a-3d2e1f0a9b8c';

test('the default reason (gone) says the link may be old, never that the browser will open it', async () => {
  await render(<InvalidLinkScreen url={LINK} onHome={jest.fn()} />);
  expect(screen.getByText(L.invalidBody)).toBeOnTheScreen();
  expect(screen.queryByText(L.wrongAccountBody)).toBeNull();
  expect(screen.queryByRole('button', { name: L.signOut })).toBeNull();
  expect(screen.getByTestId('empty-mark', { includeHiddenElements: true })).toBeTruthy();
});

test('wrongAccount: the body names another account and «تسجيل الخروج» signs out', async () => {
  const onSignOut = jest.fn();
  const onHome = jest.fn();
  await render(
    <InvalidLinkScreen url={LINK} onHome={onHome} reason="wrongAccount" onSignOut={onSignOut} />,
  );
  expect(screen.getByRole('header', { name: L.invalidTitle })).toBeOnTheScreen();
  expect(screen.getByText(L.wrongAccountBody)).toBeOnTheScreen();
  expect(screen.queryByText(L.invalidBody)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: L.signOut }));
  expect(onSignOut).toHaveBeenCalledTimes(1);
  expect(onHome).not.toHaveBeenCalled();
  expect(openBrowserAsync).not.toHaveBeenCalled();
});

test('wrongAccount with no onSignOut shows no sign-out button', async () => {
  await render(<InvalidLinkScreen url={LINK} onHome={jest.fn()} reason="wrongAccount" />);
  expect(screen.getByText(L.wrongAccountBody)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: L.signOut })).toBeNull();
});

test('the screen owns both safe areas and scrolls, so a large font keeps the buttons reachable', async () => {
  await render(<InvalidLinkScreen url={LINK} onHome={jest.fn()} />);
  const root = screen.getByTestId('invalid-link-screen');
  expect(root.props.edges).toMatchObject({ top: 'additive', bottom: 'additive' });
  const scroller = within(root).getByTestId('invalid-link-scroll');
  expect(within(scroller).getByRole('button', { name: L.home })).toBeOnTheScreen();
});
