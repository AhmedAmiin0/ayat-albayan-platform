import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { logWarning } from '../../../lib/log/log';
import type { UpdatesPort } from '../updates.port';
import { useUpdateReady } from '../use-update-ready';

jest.mock('../../../lib/log/log', () => ({ logWarning: jest.fn() }));

let change: (state: AppStateStatus) => void = () => undefined;
const remove = jest.fn();

function port(answer: 'ready' | 'none' | Error): jest.Mocked<UpdatesPort> {
  return {
    fetchIfAvailable: jest.fn(async () => {
      if (answer instanceof Error) throw answer;
      return answer;
    }),
    reload: jest.fn(async () => undefined),
    running: jest.fn(() => ({ version: '1', buildNumber: '1', updateId: null, createdAt: null })),
  };
}
const foreground = (state: AppStateStatus) => act(async () => change(state));

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
    change = handler;
    return { remove };
  });
});
afterEach(() => jest.restoreAllMocks());

test('nothing is checked at mount: Expo checks at launch', async () => {
  const source = port('ready');
  const { result } = await renderHook(() => useUpdateReady(source));
  expect(source.fetchIfAvailable).not.toHaveBeenCalled();
  expect(result.current.ready).toBe(false);
});

test('coming back to the foreground checks, and a downloaded update makes it ready', async () => {
  const source = port('ready');
  const { result } = await renderHook(() => useUpdateReady(source));
  await foreground('active');
  expect(source.fetchIfAvailable).toHaveBeenCalledTimes(1);
  expect(result.current.ready).toBe(true);
});

test('going to the background checks nothing', async () => {
  const source = port('ready');
  await renderHook(() => useUpdateReady(source));
  await foreground('background');
  expect(source.fetchIfAvailable).not.toHaveBeenCalled();
});

test('a second return inside 10 minutes does not check again', async () => {
  const source = port('none');
  await renderHook(() => useUpdateReady(source));
  await foreground('active');
  await foreground('active');
  expect(source.fetchIfAvailable).toHaveBeenCalledTimes(1);
});

test('a network error is swallowed: not ready, nothing logged, nothing thrown', async () => {
  const source = port(new Error('Network request failed'));
  const { result } = await renderHook(() => useUpdateReady(source));
  await foreground('active');
  expect(result.current.ready).toBe(false);
  expect(logWarning).not.toHaveBeenCalled();
});

test('the app never reloads by itself, only when restart is called', async () => {
  const source = port('ready');
  const { result } = await renderHook(() => useUpdateReady(source));
  await foreground('active');
  expect(source.reload).not.toHaveBeenCalled();
  await act(async () => result.current.restart());
  expect(source.reload).toHaveBeenCalledTimes(1);
});

test('a reload the platform refuses is logged and does not throw', async () => {
  const source = port('ready');
  source.reload.mockRejectedValueOnce(new Error('no reload'));
  const { result } = await renderHook(() => useUpdateReady(source));
  await act(async () => result.current.restart());
  expect(logWarning).toHaveBeenCalledTimes(1);
});

test('unmounting removes the AppState listener', async () => {
  const { unmount } = await renderHook(() => useUpdateReady(port('none')));
  await unmount();
  expect(remove).toHaveBeenCalled();
});
