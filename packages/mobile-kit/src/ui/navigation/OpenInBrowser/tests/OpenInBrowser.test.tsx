import { fireEvent, render, screen } from '@testing-library/react-native';
import { openBrowserAsync, WebBrowserResultType } from 'expo-web-browser';
import { t } from '../../../../lib/i18n/i18n';
import { OpenInBrowser } from '../OpenInBrowser';

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(),
  WebBrowserResultType: { OPENED: 'opened' },
}));

const L = t.appLinks;
const LINK = 'https://app.ayatalbayan.com/meeting/1';
const opened = jest.mocked(openBrowserAsync);
const press = () => fireEvent.press(screen.getByRole('button', { name: L.openInBrowser }));

beforeEach(() => opened.mockReset().mockResolvedValue({ type: WebBrowserResultType.OPENED }));

test('a press opens the address as it came, in a browser tab, and says nothing', async () => {
  await render(<OpenInBrowser url={LINK} variant="ghost" />);
  expect(opened).not.toHaveBeenCalled();
  await press();
  expect(opened.mock.calls).toEqual([[LINK]]);
  expect(screen.queryByText(L.browserFailed)).toBeNull();
});

test('no browser: said under the button, until a later press opens one', async () => {
  opened.mockRejectedValueOnce(new Error('no browser'));
  await render(<OpenInBrowser url={LINK} variant="ghost" />);
  await press();
  expect(await screen.findByText(L.browserFailed)).toBeOnTheScreen();
  await press();
  expect(screen.queryByText(L.browserFailed)).toBeNull();
  expect(opened).toHaveBeenCalledTimes(2);
});
