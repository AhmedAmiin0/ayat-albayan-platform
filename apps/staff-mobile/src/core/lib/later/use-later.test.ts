import { act, renderHook } from '@testing-library/react-native';
import { useLater } from './use-later';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('runs the step once the wait is over', async () => {
  const step = jest.fn();
  const hook = await renderHook(() => useLater(350));
  hook.result.current(step);
  expect(step).not.toHaveBeenCalled();
  await act(async () => jest.advanceTimersByTime(350));
  expect(step).toHaveBeenCalledTimes(1);
});

test('a newer step replaces the one still waiting', async () => {
  const first = jest.fn();
  const second = jest.fn();
  const hook = await renderHook(() => useLater(350));
  hook.result.current(first);
  hook.result.current(second);
  await act(async () => jest.advanceTimersByTime(350));
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledTimes(1);
});

test('left within the wait: nothing runs', async () => {
  const step = jest.fn();
  const hook = await renderHook(() => useLater(350));
  hook.result.current(step);
  await hook.unmount();
  await act(async () => jest.advanceTimersByTime(350));
  expect(step).not.toHaveBeenCalled();
});
