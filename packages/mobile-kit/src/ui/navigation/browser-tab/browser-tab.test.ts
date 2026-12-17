import { WebBrowserResultType, openBrowserAsync } from 'expo-web-browser';
import { browserTabPort } from './browser-tab.registry';

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(),
  WebBrowserResultType: { OPENED: 'opened' },
}));

const opened = jest.mocked(openBrowserAsync);
const LINK = 'https://app.ayatalbayan.com/report/abc';

beforeEach(() => opened.mockReset());

test('the expo tab opens the url in an in-app browser tab', async () => {
  opened.mockResolvedValue({ type: WebBrowserResultType.OPENED });
  await browserTabPort().open(LINK);
  expect(opened).toHaveBeenCalledWith(LINK);
});

test('a tab the platform cannot open rejects, so the caller can log it', async () => {
  opened.mockRejectedValue(new Error('no browser'));
  await expect(browserTabPort().open(LINK)).rejects.toThrow('no browser');
});
