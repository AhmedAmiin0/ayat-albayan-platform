import { useEffect, useRef } from 'react';

export interface PickOnce<T> {
  /** Whether a pick is still wanted (a hint is set and nothing is picked yet). */
  wanted: boolean;
  /** The loaded options; undefined while they load. */
  items: readonly T[] | undefined;
  match: (item: T) => boolean;
  onPick: (item: T) => void;
}

/**
 * Looks for the hinted option once, the first time it is wanted and the options have loaded;
 * a miss is final too, so a later reload never overrides what the user chose.
 */
export function usePickOnce<T>({ wanted, items, match, onPick }: PickOnce<T>): void {
  const done = useRef(false);
  useEffect(() => {
    if (done.current || !wanted || !items) return;
    done.current = true;
    const found = items.find(match);
    if (found !== undefined) onPick(found);
  }, [wanted, items, match, onPick]);
}
