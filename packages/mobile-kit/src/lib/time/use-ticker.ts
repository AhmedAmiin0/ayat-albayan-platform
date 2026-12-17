import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * `read()` again every `everyMs` and at once back in the foreground (a background timer is
 * paused); the timer and the AppState listener go on unmount. `read` is a module function.
 */
export function useTicker<T>(read: () => T, everyMs: number): T {
  const [value, setValue] = useState(read);
  useEffect(() => {
    const tick = () => setValue(() => read());
    const id = setInterval(tick, everyMs);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [read, everyMs]);
  return value;
}
