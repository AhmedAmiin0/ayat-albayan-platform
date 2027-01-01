import { NavigationContext } from 'expo-router/build/react-navigation/core/NavigationContext';
import { NavigationRouteContext } from 'expo-router/build/react-navigation/core/NavigationProvider';
import { use, useEffect } from 'react';
import { holdRoom, screensAbove } from '../model/running-room';

/**
 * While this room screen is in a navigator, an opener (a chat banner, a push) returns to it and
 * pops what sits above it. Read from the contexts, so a test outside a navigator holds nothing.
 * Not `running` (its preview, its end) it holds nothing either: it has no LiveKit client to double,
 * and the push for the next lesson must open that lesson, not this screen.
 */
export function useRunningRoom(running: boolean): void {
  const navigation = use(NavigationContext);
  const key = use(NavigationRouteContext)?.key;
  useEffect(() => {
    if (!running || !navigation || key === undefined) return undefined;
    return holdRoom(() => {
      const stack = navigation.getState();
      const above = screensAbove(stack, key);
      // No `target`: with one, the router pops the sender (this room), not what is above it.
      if (above) navigation.dispatch({ type: 'POP', payload: { count: above } });
      return above !== null;
    });
  }, [running, navigation, key]);
}
