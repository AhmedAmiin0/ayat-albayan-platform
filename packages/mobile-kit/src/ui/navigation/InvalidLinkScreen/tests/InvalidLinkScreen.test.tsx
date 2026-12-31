import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { WebBrowserResultType, openBrowserAsync } from 'expo-web-browser';
import { Platform, StyleSheet } from 'react-native';
import { shape } from '../../../../theme';
import { t } from '../../../../lib/i18n/i18n';
import { InvalidLinkScreen } from '../InvalidLinkScreen';

jest.mock('expo-web-browser', () => ({
  getCustomTabsSupportingBrowsersAsync: async () => ({ browserPackages: ['browser'] }),
  openBrowserAsync: jest.fn(),
  WebBrowserResultType: { OPENED: 'opened' },
}));

const L = t.appLinks;
const LINK = 'https://family.ayatalbayan.com/lesson/not-a-lesson';
const opened = jest.mocked(openBrowserAsync);

beforeEach(() => {
  jest.replaceProperty(Platform, 'OS', 'android');
  opened.mockReset().mockResolvedValue({ type: WebBrowserResultType.OPENED });
});

async function show() {
  const onHome = jest.fn();
  await render(<InvalidLinkScreen url={LINK} onHome={onHome} />);
  return onHome;
}

test('a header title and a one-line body say the link cannot open in the app', async () => {
  await show();
  expect(screen.getByRole('header', { name: L.invalidTitle })).toBeOnTheScreen();
  expect(screen.getByText(L.invalidBody)).toBeOnTheScreen();
});

test('«فتح في المتصفح» opens the original link in an in-app browser tab', async () => {
  const onHome = await show();
  await fireEvent.press(screen.getByRole('button', { name: L.openInBrowser }));
  await waitFor(() => expect(opened).toHaveBeenCalledWith(LINK, { browserPackage: 'browser' }));
  expect(onHome).not.toHaveBeenCalled();
});

test('the second button goes back to the app home without opening a tab', async () => {
  const onHome = await show();
  await fireEvent.press(screen.getByRole('button', { name: L.home }));
  expect(onHome).toHaveBeenCalledTimes(1);
  expect(opened).not.toHaveBeenCalled();
});

test('a tab that fails to open is said under the button and logged; the screen stays', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  opened.mockRejectedValue(new Error('no browser'));
  await show();
  await fireEvent.press(screen.getByRole('button', { name: L.openInBrowser }));
  expect(await screen.findByText(L.browserFailed)).toBeOnTheScreen();
  expect(warn).toHaveBeenCalled();
  expect(screen.getByRole('header', { name: L.invalidTitle })).toBeOnTheScreen();
  warn.mockRestore();
});

test('both buttons keep at least a 44 pt touch target', async () => {
  await show();
  const heights = screen
    .getAllByRole('button')
    .map((b) => Number(StyleSheet.flatten(b.props.style).minHeight));
  expect(heights).toHaveLength(2);
  heights.forEach((h) => expect(h).toBeGreaterThanOrEqual(shape.control.touch));
});
