import { fireEvent, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams, usePathname } from 'expo-router';
import { ApiError, t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { reportPage } from '@/portal/portal.fixtures';
import { ReportLinkScreen } from '@/links/ReportLinkScreen';

const mockApi = mockCall();
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(),
  usePathname: jest.fn(),
}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => undefined) }));

const L = t.appLinks;
const PUBLIC_ID = 'aaaabbbbccccddddeeeeffff00002222';
const browser = jest.requireMock<{ openBrowserAsync: jest.Mock }>('expo-web-browser');

function open(id: string) {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id });
  jest.mocked(usePathname).mockReturnValue(`/link/report/${id}`);
  return renderWithQuery(<ReportLinkScreen />, freshQueryClient());
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('a report link reads its page by public id and shows the report', async () => {
  mockApi.onRead(() => reportPage());
  await open(PUBLIC_ID);
  expect(await screen.findAllByText(t.enums.grade.excellent)).not.toHaveLength(0);
  expect(screen.getByText(t.portal.app.report.title)).toBeTruthy();
  expect(screen.getByText(/سارة · /)).toBeTruthy();
  expect(mockApi.reads().map((read) => read.path)).toEqual([`/report-pages/${PUBLIC_ID}`]);
});

test('an unknown or foreign link (404) shows the invalid-link screen for the original link', async () => {
  mockApi.onRead(() => {
    throw new ApiError(404, { code: 'not_found' });
  });
  await open(PUBLIC_ID);
  expect(await screen.findByRole('header', { name: L.invalidTitle })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: L.openInBrowser }));
  const url = `https://app.ayatalbayan.com/report/${PUBLIC_ID}`;
  expect(browser.openBrowserAsync).toHaveBeenCalledWith(url);
});

test('a malformed id is invalid at once, with no read; home leaves for the tabs', async () => {
  await open('not-a-public-id');
  expect(screen.getByRole('header', { name: L.invalidTitle })).toBeTruthy();
  expect(mockApi.reads()).toEqual([]);
  await fireEvent.press(screen.getByRole('button', { name: L.home }));
  expect(router.replace).toHaveBeenCalledWith('/');
});

test('a link with no id at all is invalid too, never a crash', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  jest.mocked(usePathname).mockReturnValue('/link/report');
  await renderWithQuery(<ReportLinkScreen />, freshQueryClient());
  expect(screen.getByRole('header', { name: L.invalidTitle })).toBeTruthy();
  expect(mockApi.reads()).toEqual([]);
});

test('a server failure is not called invalid: the read offers a retry', async () => {
  mockApi.onRead(() => {
    throw new ApiError(500, null);
  });
  await open(PUBLIC_ID);
  expect(await screen.findByRole('button', { name: t.mobile.retry })).toBeTruthy();
  expect(screen.queryByRole('header', { name: L.invalidTitle })).toBeNull();
});

test('opened cold from the link, back goes home: there is no screen beneath', async () => {
  mockApi.onRead(() => reportPage());
  jest.mocked(router.canGoBack).mockReturnValueOnce(false);
  await open(PUBLIC_ID);
  await fireEvent.press(await screen.findByRole('button', { name: t.common.back }));
  expect(router.replace).toHaveBeenCalledWith('/');
  expect(router.back).not.toHaveBeenCalled();
});

test('the page is read with meta.noPersist: its signed links never reach the disk cache', async () => {
  mockApi.onRead(() => reportPage());
  const client = freshQueryClient();
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: PUBLIC_ID });
  jest.mocked(usePathname).mockReturnValue(`/link/report/${PUBLIC_ID}`);
  await renderWithQuery(<ReportLinkScreen />, client);
  expect(await screen.findByText(t.portal.app.report.title)).toBeTruthy();
  expect(
    client
      .getQueryCache()
      .getAll()
      .map((query) => query.meta),
  ).toContainEqual({
    noPersist: true,
  });
});
