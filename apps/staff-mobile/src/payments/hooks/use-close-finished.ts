import { NavigationContext } from 'expo-router/build/react-navigation/core/NavigationContext';
import { use, useEffect, useEffectEvent } from 'react';
import { useScreenFocused } from '@ab/mobile-kit';

/**
 * Closes a finished screen. In front it goes back; behind another one it leaves its own stack, so
 * that nothing else closes and the next visit opens a new one. `target` keeps the action in that
 * stack: a screen with nothing under it stays, and goes back once it is in front.
 */
export function useCloseFinished(finished: boolean, onBack: () => void): void {
  const navigation = use(NavigationContext);
  const focused = useScreenFocused();
  const leave = () =>
    navigation?.dispatch(({ key }) => ({ type: 'POP', payload: { count: 1 }, target: key }));
  const close = useEffectEvent(focused ? onBack : leave);
  useEffect(() => {
    if (finished) close();
  }, [finished, focused]);
}
