import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

const cameBack = (state: AppStateStatus): boolean => state === 'active';

/** Calls `onActive` each time the app returns to the foreground (not at mount). */
export function useOnAppActive(onActive: () => void): void {
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (!cameBack(state)) return;
      onActive();
    });
    return () => sub.remove();
  }, [onActive]);
}
