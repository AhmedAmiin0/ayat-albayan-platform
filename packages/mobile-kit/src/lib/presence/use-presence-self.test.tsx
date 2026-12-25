import { presenceRoutes } from '@ab/shared';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { mockCall } from '@ab/testing/mock-call';
import { realtime } from '@ab/testing/presence-realtime';
import { freshQueryClient, queryWrapper } from '../../testing/query';
import { usePresenceSelf } from './use-presence-self';

const mockApi = mockCall();
jest.mock('../http/api', () => ({
  ...jest.requireActual('../http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('../http/supabase', () =>
  jest.requireActual('@ab/testing/presence-realtime').realtime.module(),
);

let appState: ((s: AppStateStatus) => void)[] = [];

beforeEach(() => {
  mockApi.reset('read');
  realtime.reset();
  appState = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
    appState.push(handler);
    return { remove: jest.fn() };
  });
});

const mount = (id: string) =>
  renderHook(({ who }: { who: string }) => usePresenceSelf(who), {
    initialProps: { who: id },
    wrapper: queryWrapper(freshQueryClient()),
  });

test('signed in and enabled: tracks its own topic; background, sign-out and unmount leave', async () => {
  mockApi.onRead(() => ({ enabled: true }));
  const hook = await mount('u1');
  await waitFor(() => expect(realtime.isOpen('u1')).toBe(true));
  expect(mockApi.reads()).toEqual([
    expect.objectContaining({ method: 'GET', path: presenceRoutes.self.path }),
  ]);
  await act(async () => realtime.joinAll());
  expect(realtime.tracked('u1')).toHaveLength(1);
  await act(async () => appState.forEach((h) => h('background')));
  expect(realtime.isOpen('u1')).toBe(false);
  await act(async () => appState.forEach((h) => h('active')));
  await waitFor(() => expect(realtime.isOpen('u1')).toBe(true));
  await hook.rerender({ who: '' });
  expect(realtime.isOpen('u1')).toBe(false);
});

test('presence off: never tracks', async () => {
  mockApi.onRead(() => ({ enabled: false }));
  await mount('u1');
  await waitFor(() => expect(mockApi.reads()).not.toHaveLength(0));
  expect(realtime.topics()).toEqual([]);
});

test('signed out: no request, no track', async () => {
  await mount('');
  expect(mockApi.reads()).toHaveLength(0);
  expect(realtime.topics()).toEqual([]);
});
