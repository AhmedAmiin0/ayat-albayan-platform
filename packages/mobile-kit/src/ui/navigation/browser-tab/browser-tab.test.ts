import {
  WebBrowserResultType,
  getCustomTabsSupportingBrowsersAsync,
  openBrowserAsync,
} from 'expo-web-browser';
import { LINK_AUDIENCES } from '@ab/shared';
import { Platform } from 'react-native';
import { browserTabPort } from './browser-tab.registry';

jest.mock('expo-web-browser', () => ({
  getCustomTabsSupportingBrowsersAsync: jest.fn(),
  openBrowserAsync: jest.fn(),
  WebBrowserResultType: { OPENED: 'opened' },
}));

const opened = jest.mocked(openBrowserAsync);
const browsers = jest.mocked(getCustomTabsSupportingBrowsersAsync);
const CHROME = 'com.android.chrome';
const FIREFOX = 'org.mozilla.firefox';
const CLAIMED = 'https://app.ayatalbayan.com/report/abc';
const OPEN_PAGE = 'https://app.ayatalbayan.com/m/abc';
const found = (over: object = {}) => ({ browserPackages: [], servicePackages: [], ...over });
const claimedUrls = LINK_AUDIENCES.filter((row) => row.claimed).map(
  (row) => `https://${row.host}${row.prefix}abc`,
);

beforeEach(() => {
  jest.replaceProperty(Platform, 'OS', 'android');
  opened.mockReset().mockResolvedValue({ type: WebBrowserResultType.OPENED });
  browsers.mockReset().mockResolvedValue(found({ browserPackages: [FIREFOX, CHROME] }));
});
afterEach(() => jest.restoreAllMocks());

test.each(claimedUrls)('Android: %s, which an app claims, names its browser', async (url) => {
  await browserTabPort().open(url);
  expect(opened.mock.calls).toEqual([[url, { browserPackage: FIREFOX }]]);
});

test('the browser the person prefers, then their default, then any that can', async () => {
  const both = { preferredBrowserPackage: CHROME, defaultBrowserPackage: FIREFOX };
  browsers.mockResolvedValueOnce(found({ ...both, browserPackages: [FIREFOX, CHROME] }));
  await browserTabPort().open(CLAIMED);
  expect(opened).toHaveBeenLastCalledWith(CLAIMED, { browserPackage: CHROME });
  const only = { defaultBrowserPackage: CHROME, browserPackages: [FIREFOX, CHROME] };
  browsers.mockResolvedValueOnce(found(only));
  await browserTabPort().open(CLAIMED);
  expect(opened).toHaveBeenLastCalledWith(CLAIMED, { browserPackage: CHROME });
});

test('no browser to name: a claimed address is never opened, the caller hears it', async () => {
  browsers.mockResolvedValue(found());
  await expect(browserTabPort().open(CLAIMED)).rejects.toThrow('no_browser');
  expect(opened).not.toHaveBeenCalled();
});

test('an address no app claims opens as before, and so does any on iOS', async () => {
  await browserTabPort().open(OPEN_PAGE);
  expect(opened).toHaveBeenLastCalledWith(OPEN_PAGE);
  jest.replaceProperty(Platform, 'OS', 'ios');
  await browserTabPort().open(CLAIMED);
  expect(opened).toHaveBeenLastCalledWith(CLAIMED);
  expect(browsers).not.toHaveBeenCalled();
});

test('a tab the platform cannot open rejects, so the caller can log it', async () => {
  opened.mockRejectedValue(new Error('no browser'));
  await expect(browserTabPort().open(OPEN_PAGE)).rejects.toThrow('no browser');
});
