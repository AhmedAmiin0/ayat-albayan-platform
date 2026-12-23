import { render } from '@testing-library/react-native';
import { NavigationContext } from 'expo-router/build/react-navigation/core/NavigationContext';
import { NavigationRouteContext } from 'expo-router/build/react-navigation/core/NavigationProvider';
import type { ComponentProps } from 'react';
import { backToRunningRoom } from '../model/running-room';
import { useRunningRoom } from './use-running-room';

type Navigation = NonNullable<ComponentProps<typeof NavigationContext.Provider>['value']>;

function Room() {
  useRunningRoom();
  return null;
}

const routes = [
  { key: 'tabs', name: '(tabs)' },
  { key: 'room-1', name: 'room/[id]' },
  { key: 'chat-1', name: 'room-chat/[id]' },
];

function inStack(index: number) {
  const dispatch = jest.fn();
  const getState = () => ({ key: 'root-stack', index, routes: routes.slice(0, index + 1) });
  const navigation = { dispatch, getState } as unknown as Navigation;
  const tree = (
    <NavigationContext value={navigation}>
      <NavigationRouteContext value={{ key: 'room-1', name: 'room/[id]' }}>
        <Room />
      </NavigationRouteContext>
    </NavigationContext>
  );
  return { dispatch, tree };
}

test('from the chat over the room, the opener pops back to the running room', async () => {
  const { dispatch, tree } = inStack(2);
  const view = await render(tree);
  expect(backToRunningRoom()).toBe(true);
  expect(dispatch).toHaveBeenCalledWith({
    type: 'POP',
    payload: { count: 1 },
    target: 'root-stack',
  });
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

test('outside a navigator the room holds nothing', async () => {
  const view = await render(<Room />);
  expect(backToRunningRoom()).toBe(false);
  await view.unmount();
});
