import { renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { openBrowserAsync, WebBrowserResultType } from 'expo-web-browser';
import { useOpenExternal } from '@/core/links/use-open-external';

jest.mock('expo-web-browser', () => ({
  ...jest.requireActual('expo-web-browser'),
  openBrowserAsync: jest.fn(),
}));
jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => false) },
}));
const opened = jest.mocked(openBrowserAsync);
const URL = 'https://meet.google.com/abc-defg-hij';

beforeEach(() => jest.clearAllMocks());

test('nothing opens while the target is unknown or held in the classroom', async () => {
  const { result } = await renderHook(() => useOpenExternal(null));
  expect(result.current).toBeNull();
  expect(opened).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
});

test('the meeting opens once in a tab, the teacher landing replacing the link screen', async () => {
  opened.mockResolvedValue({ type: WebBrowserResultType.OPENED });
  const { rerender } = await renderHook(() => useOpenExternal(URL));
  await rerender({});
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/teacher/today'));
  expect(opened).toHaveBeenCalledTimes(1);
  expect(opened).toHaveBeenCalledWith(URL);
});

test('pressed over another screen: back to it, and no landing', async () => {
  opened.mockResolvedValue({ type: WebBrowserResultType.OPENED });
  jest.mocked(router.canGoBack).mockReturnValueOnce(true);
  await renderHook(() => useOpenExternal(URL, 'admin'));
  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
  expect(router.replace).not.toHaveBeenCalled();
});

test('a tab that cannot open stays on the link screen, naming the meeting for the browser', async () => {
  opened.mockRejectedValue(new Error('no browser'));
  const { result } = await renderHook(() => useOpenExternal(URL));
  await waitFor(() => expect(result.current).toBe(URL));
  expect(router.replace).not.toHaveBeenCalled();
});
