import { render } from '@testing-library/react-native';
import { NavigationContext } from 'expo-router/build/react-navigation/core/NavigationContext';
import { NavigationRouteContext } from 'expo-router/build/react-navigation/core/NavigationProvider';
import { StackRouter } from 'expo-router/build/react-navigation/routers';
import type { ComponentProps } from 'react';
import { backToRunningRoom } from '../model/running-room';
import { useRunningRoom } from './use-running-room';

type Navigation = NonNullable<ComponentProps<typeof NavigationContext.Provider>['value']>;

function Room({ running = true }: { running?: boolean }) {
  useRunningRoom(running);
  return null;
}

const routes = [
  { key: 'tabs', name: '(tabs)' },
  { key: 'room-1', name: 'room/[id]' },
  { key: 'chat-1', name: 'room-chat/[id]' },
];

type Sent = Parameters<ReturnType<typeof StackRouter>['getStateForAction']>[1];
const NAMES = { routeNames: routes.map((r) => r.name), routeParamList: {}, routeGetIdList: {} };

function inStack(index: number, running = true) {
  let open = routes.slice(0, index + 1);
  const getState = () => ({
    key: 'root-stack',
    type: 'stack' as const,
    stale: false as const,
    index: open.length - 1,
    routes: open,
    routeNames: NAMES.routeNames,
    preloadedRoutes: [],
  });
  // As the library does: the screen that sends is added as the source, then the router answers.
  const dispatch = jest.fn((action: Sent) => {
    const sent = { source: 'room-1', ...action };
    const next = StackRouter({}).getStateForAction(getState(), sent, NAMES);
    open = routes.filter((r) => next?.routes.some((left) => left.key === r.key));
  });
  const navigation = { dispatch, getState } as unknown as Navigation;
  const tree = (
    <NavigationContext value={navigation}>
      <NavigationRouteContext value={{ key: 'room-1', name: 'room/[id]' }}>
        <Room running={running} />
      </NavigationRouteContext>
    </NavigationContext>
  );
  return { dispatch, tree, open: () => open.map((r) => r.key) };
}

test('from the chat over the room, the opener pops back to the running room', async () => {
  const { tree, open } = inStack(2);
  const view = await render(tree);
  expect(backToRunningRoom()).toBe(true);
  expect(open()).toEqual(['tabs', 'room-1']);
  await view.unmount();
  expect(backToRunningRoom()).toBe(false);
});

test('with the room on top nothing navigates and no room is added', async () => {
  const { dispatch, tree } = inStack(1);
  const view = await render(tree);
  expect(backToRunningRoom()).toBe(true);
  expect(dispatch).not.toHaveBeenCalled();
  await view.unmount();
});

test('an ended room or a preview holds nothing: the next lesson opens its own room', async () => {
  const { dispatch, tree } = inStack(1, false);
  const view = await render(tree);
  expect(backToRunningRoom()).toBe(false);
  expect(dispatch).not.toHaveBeenCalled();
  await view.unmount();
});

test('outside a navigator the room holds nothing', async () => {
  const view = await render(<Room />);
  expect(backToRunningRoom()).toBe(false);
  await view.unmount();
});
