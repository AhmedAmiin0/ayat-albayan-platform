import { useEffect, useRef } from 'react';

interface Preselected<T> {
  /** Every value to choose from is known. */
  ready: boolean;
  value: T | undefined;
  picked: boolean;
  pick: (value: T) => void;
}

/** Picks `value` once per visit: in the first list, and only while nothing is picked. */
export function usePreselected<T>({ ready, value, picked, pick }: Preselected<T>) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current || picked || !ready) return;
    done.current = true;
    if (value !== undefined) pick(value);
  }, [ready, value, picked, pick]);
}
