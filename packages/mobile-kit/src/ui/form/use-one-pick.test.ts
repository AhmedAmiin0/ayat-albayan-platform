import { act, renderHook } from '@testing-library/react-native';
import { useOnePick } from './use-one-pick';

const mount = async () => (await renderHook(() => useOnePick())).result;

test('a tap while a pick is open is ignored; once it settles the next one runs', async () => {
  const onePick = await mount();
  let settle: () => void = () => undefined;
  const first = jest.fn(() => new Promise<void>((resolve) => (settle = resolve)));
  const second = jest.fn(async () => undefined);
  onePick.current(first);
  onePick.current(second);
  expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 0]);
  await act(async () => settle());
  onePick.current(second);
  expect(second).toHaveBeenCalledTimes(1);
});

test('each screen has its own: a pick left open on one never blocks another', async () => {
  const [left, right] = [await mount(), await mount()];
  const run = jest.fn(async () => undefined);
  left.current(() => new Promise(() => undefined));
  right.current(run);
  expect(run).toHaveBeenCalledTimes(1);
});
