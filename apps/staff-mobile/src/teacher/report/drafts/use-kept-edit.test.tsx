import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import { readStoredDraft } from './draft-storage';
import { useKeptEdit } from './use-kept-edit';

const SENT = '{"notes":"مرسل"}';

beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
});
afterEach(() => jest.useRealTimers());

function mount(enabled: boolean) {
  return renderHook(
    (props: { body: string }) => useKeptEdit({ id: 'r-1', enabled, body: props.body }),
    {
      initialProps: { body: SENT },
    },
  );
}

test('corrections to a sent report are kept on the phone against the sent copy', async () => {
  const view = await mount(true);
  await view.rerender({ body: '{"notes":"مصحح"}' });
  await act(async () => jest.advanceTimersByTime(1000));
  jest.useRealTimers();
  expect(await readStoredDraft('r-1')).toEqual({ body: '{"notes":"مصحح"}', base: SENT });
});

test('nothing is kept before a change, nor outside the edit', async () => {
  const idle = await mount(true);
  await act(async () => jest.advanceTimersByTime(1000));
  await idle.unmount();
  const locked = await mount(false);
  await locked.rerender({ body: '{"notes":"x"}' });
  await act(async () => jest.advanceTimersByTime(1000));
  jest.useRealTimers();
  expect(await readStoredDraft('r-1')).toBeNull();
});
