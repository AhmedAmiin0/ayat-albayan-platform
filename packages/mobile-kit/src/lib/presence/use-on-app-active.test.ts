import { renderHook } from '@testing-library/react-native';
import { act } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useOnAppActive } from './use-on-app-active';

let change: (state: AppStateStatus) => void = () => undefined;
const remove = jest.fn();

beforeEach(() => {
  remove.mockClear();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
    change = handler;
    return { remove };
  });
});
afterEach(() => jest.restoreAllMocks());

test('calls back on active only: not at mount, not for inactive or background', async () => {
  const onActive = jest.fn();
  await renderHook(() => useOnAppActive(onActive));
  expect(onActive).not.toHaveBeenCalled();
  await act(async () => change('background'));
  await act(async () => change('inactive'));
  expect(onActive).not.toHaveBeenCalled();
  await act(async () => change('active'));
  expect(onActive).toHaveBeenCalledTimes(1);
});

test('removes the listener on unmount', async () => {
  const { unmount } = await renderHook(() => useOnAppActive(jest.fn()));
  await unmount();
  expect(remove).toHaveBeenCalledTimes(1);
});
