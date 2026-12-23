import { NavigationContext } from 'expo-router/build/react-navigation/core/NavigationContext';
import { NavigationRouteContext } from 'expo-router/build/react-navigation/core/NavigationProvider';
import { use, useEffect } from 'react';
import { holdRoom, screensAbove } from '../model/running-room';

/**
 * While this room screen is in a navigator, an opener (a chat banner, a push) returns to it and
 * pops what sits above it. Read from the contexts, so a test outside a navigator holds nothing.
 */
export function useRunningRoom(): void {
  const navigation = use(NavigationContext);
  const key = use(NavigationRouteContext)?.key;
  useEffect(() => {
    if (!navigation || key === undefined) return undefined;
    return holdRoom(() => {
      const stack = navigation.getState();
      const above = screensAbove(stack, key);
      if (above) navigation.dispatch({ type: 'POP', payload: { count: above }, target: stack.key });
      return above !== null;
    });
  }, [navigation, key]);
}
