import { act, renderHook } from '@testing-library/react-native';
import { realtime } from '@ab/testing/presence-realtime';
import { usePresenceWatch } from './use-presence-watch';

jest.mock('../http/supabase', () =>
  jest.requireActual('@ab/testing/presence-realtime').realtime.module(),
);
jest.mock('../../ui/connecting/use-screen-focus/use-screen-focus', () => ({ useScreenFocused: () => true }));

beforeEach(() => realtime.reset());

test('leaves the own topic as soon as the viewer is known', async () => {
  const people = ['me', 'peer'];
  const hook = await renderHook(
    ({ selfId }: { selfId: string }) => usePresenceWatch(people, true, selfId),
    { initialProps: { selfId: '' } },
  );
  await act(async () => undefined);
  expect(realtime.isOpen('me')).toBe(true);
  await hook.rerender({ selfId: 'me' });
  await act(async () => realtime.joinAll());
  expect(realtime.isOpen('me')).toBe(false);
  expect(realtime.isOpen('peer')).toBe(true);
  expect(hook.result.current).toEqual({ live: true, online: new Set(['me']) });
});
