import { useScreenFocused } from '@ab/mobile-kit';
import {
  NavigationContext,
  NavigationRouteContext,
  PreventRemoveContext,
} from 'expo-router/react-navigation';
import { use, useEffect, useId } from 'react';
import { BackHandler } from 'react-native';

const stay = (): true => true;

/**
 * Android's back. The handler is added when the holding starts, so it is the newest and runs before
 * the tab's own (useTabListBack), which leaves a lone page for its list.
 */
function useAndroidBackHeld(holds: boolean): void {
  useEffect(() => {
    if (!holds) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', stay);
    return () => sub.remove();
  }, [holds]);
}

const refuse = (event: { preventDefault: () => void }): void => event.preventDefault();

/**
 * Whatever takes the page off its stack: the swipe back on iPhone, which the native stack refuses
 * for a prevented route, and a press on the open tab, which goes to the stack's first page. The two
 * steps of react-navigation's usePreventRemove, read from the contexts, so a test outside a
 * navigator holds nothing. A sign-out is no such step: it takes the whole stack away.
 */
function useRemovalHeld(holds: boolean): void {
  const id = useId();
  const navigation = use(NavigationContext);
  const key = use(NavigationRouteContext)?.key;
  const setPrevented = use(PreventRemoveContext)?.setPreventRemove;
  useEffect(() => {
    if (!holds || !navigation || !setPrevented || key === undefined) return undefined;
    setPrevented(id, key, true);
    const free = navigation.addListener('beforeRemove', refuse);
    return () => {
      free();
      setPrevented(id, key, false);
    };
  }, [holds, navigation, setPrevented, key, id]);
}

/**
 * While `held`, nothing leaves this page, so what comes of a sending is read on it. Another tab
 * stays free: the page is still there behind it. A page that is not the focused one holds nothing.
 */
export function usePageHeld(held: boolean): void {
  const focused = useScreenFocused();
  const holds = held && focused;
  useAndroidBackHeld(holds);
  useRemovalHeld(holds);
}
