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
  { key: 'link-1', name: 'link/[id]' },
];

type Sent = Parameters<ReturnType<typeof StackRouter>['getStateForAction']>[1];
const NAMES = { routeNames: routes.map((r) => r.name), routeParamList: {}, routeGetIdList: {} };

/** `asks`: that screen holds every step that would close it, as one that asks first does. */
function inStack(index: number, { running = true, asks = '' } = {}) {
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
    const left = routes.filter((r) => next?.routes.some(({ key }) => key === r.key));
    const held = open.some((r) => r.key === asks) && !left.some((r) => r.key === asks);
    open = held ? open : left;
  });
  // A read in the turn of a dispatch may still give the stack from before it, as the library's can.
  const before = getState();
  const navigation = { dispatch, getState: () => before } as unknown as Navigation;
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

test('a screen in between asks before it is left: only the opener’s own closes above it', async () => {
  const { dispatch, tree, open } = inStack(3, { asks: 'chat-1' });
  const view = await render(tree);
  expect(backToRunningRoom()).toBe(true);
  expect(open()).toEqual(['tabs', 'room-1', 'chat-1', 'link-1']);
  dispatch.mockClear();
  expect(backToRunningRoom({ ownFirst: true })).toBe(true);
  expect(open()).toEqual(['tabs', 'room-1', 'chat-1']);
  const one = { type: 'POP', payload: { count: 1 } };
  expect(dispatch.mock.calls).toEqual([[one], [one]]);
  await view.unmount();
});

test.each([2, 3])(
  'the opener’s own first, %s screens over the tabs: the room itself stays',
  async (index) => {
    const { tree, open } = inStack(index);
    const view = await render(tree);
    expect(backToRunningRoom({ ownFirst: true })).toBe(true);
    expect(open()).toEqual(['tabs', 'room-1']);
    await view.unmount();
  },
);

test('with the room on top nothing navigates and no room is added', async () => {
  const { dispatch, tree } = inStack(1);
  const view = await render(tree);
  expect(backToRunningRoom()).toBe(true);
  expect(dispatch).not.toHaveBeenCalled();
  await view.unmount();
});

test('an ended room or a preview holds nothing: the next lesson opens its own room', async () => {
  const { dispatch, tree } = inStack(1, { running: false });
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
