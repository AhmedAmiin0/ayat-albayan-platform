import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

type Watch = (tick: () => void) => () => void;
const nothing: Watch = () => () => undefined;

/**
 * `read()` again every `everyMs` and at once back in the foreground (a background timer is
 * paused) and whenever `watch` tells of a change; the timer and the listeners go on unmount.
 * `read` and `watch` are module functions.
 */
export function useTicker<T>(read: () => T, everyMs: number, watch = nothing): T {
  const [value, setValue] = useState(read);
  useEffect(() => {
    const tick = () => setValue(() => read());
    const id = setInterval(tick, everyMs);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    const unwatch = watch(tick);
    return () => {
      unwatch();
      clearInterval(id);
      sub.remove();
    };
  }, [read, everyMs, watch]);
  return value;
}
