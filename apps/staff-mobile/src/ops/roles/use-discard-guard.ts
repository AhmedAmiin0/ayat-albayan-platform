import { useNavigation } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';

/**
 * While `dirty`, leaving the screen (header back, swipe, Android back) is held and `onAsk` decides;
 * its `leave` lets the same navigation go on.
 */
export function useDiscardGuard(dirty: boolean, onAsk: (leave: () => void) => void): void {
  const navigation = useNavigation();
  const ask = useEffectEvent(onAsk);
  useEffect(() => {
    if (!dirty) return undefined;
    const off = navigation.addListener('beforeRemove', (e) => {
      e.preventDefault();
      ask(() => {
        off();
        navigation.dispatch(e.data.action);
      });
    });
    return off;
  }, [navigation, dirty]);
}
