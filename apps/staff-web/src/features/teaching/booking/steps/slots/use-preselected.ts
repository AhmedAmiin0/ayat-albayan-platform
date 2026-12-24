import { useEffect, useRef } from 'react';

/** Picks `value` once per visit, as soon as it is known, and only while nothing is picked. */
export function usePreselected<T>(value: T | undefined, picked: boolean, pick: (value: T) => void) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current || picked || value === undefined) return;
    done.current = true;
    pick(value);
  }, [value, picked, pick]);
}
