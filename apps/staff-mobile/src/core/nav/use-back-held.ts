import { useScreenFocused } from '@ab/mobile-kit';
import { useEffect } from 'react';
import { BackHandler } from 'react-native';

const stay = (): true => true;

/**
 * While `held`, Android's back does nothing on this screen. The handler is added when the holding
 * starts, so it is the newest and runs before the tab's own (useTabListBack); a screen that is not
 * the focused one holds nothing.
 */
export function useBackHeld(held: boolean): void {
  const focused = useScreenFocused();
  const holds = held && focused;
  useEffect(() => {
    if (!holds) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', stay);
    return () => sub.remove();
  }, [holds]);
}
