import { act, renderHook } from '@testing-library/react-native';
import { useSheetMount } from './use-sheet-mount';

const noop = () => Promise.resolve();

async function mountOpen() {
  const hook = await renderHook((open: boolean) => useSheetMount(open), { initialProps: true });
  return hook;
}

test('closed from the start: not mounted; open from the start: mounted', async () => {
  const closed = await renderHook(() => useSheetMount(false));
  expect(closed.result.current.mounted).toBe(false);
  const open = await mountOpen();
  expect(open.result.current.mounted).toBe(true);
});

test('no native sheet holds the ref (iOS): closing asks nothing and changes nothing', async () => {
  const hook = await mountOpen();
  await hook.rerender(false);
  expect(hook.result.current.sheet.current).toBeNull();
  expect(hook.result.current.mounted).toBe(true);
});

test('closing asks the sheet to hide once and unmounts when that settles', async () => {
  const hook = await mountOpen();
  const hide = jest.fn(noop);
  hook.result.current.sheet.current = { hide, expand: noop, partialExpand: noop };
  await hook.rerender(false);
  expect(hide).toHaveBeenCalledTimes(1);
  expect(hook.result.current.mounted).toBe(false);
});

test('a hide that fails still unmounts: no sheet is left behind', async () => {
  const hook = await mountOpen();
  const hide = jest.fn(() => Promise.reject(new Error('view gone')));
  hook.result.current.sheet.current = { hide, expand: noop, partialExpand: noop };
  await hook.rerender(false);
  await act(noop);
  expect(hook.result.current.mounted).toBe(false);
});

test('closed, reopened, closed again: only the last slide-out unmounts the sheet', async () => {
  const hook = await mountOpen();
  const settles: (() => void)[] = [];
  const hide = jest.fn(() => new Promise<void>((done) => settles.push(done)));
  hook.result.current.sheet.current = { hide, expand: noop, partialExpand: noop };
  await hook.rerender(false);
  await hook.rerender(true);
  await hook.rerender(false);
  expect(hide).toHaveBeenCalledTimes(2);
  await act(async () => settles[0]?.());
  expect(hook.result.current.mounted).toBe(true);
  await act(async () => settles[1]?.());
  expect(hook.result.current.mounted).toBe(false);
});
