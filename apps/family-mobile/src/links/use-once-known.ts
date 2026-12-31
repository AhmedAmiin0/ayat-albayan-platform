import { useRootGate } from '@ab/mobile-kit';
import { useEffect } from 'react';
import type { Known } from './use-once-known.types';

/** Runs `act` for the link `key` once it is known whether someone is signed in on this phone. */
export function useOnceKnown(key: string, act: (known: Known) => void): void {
  const gate = useRootGate();
  useEffect(() => {
    if (gate === 'booting') return undefined;
    let here = true;
    act({ signedIn: gate !== 'out', here: () => here });
    return () => {
      here = false;
    };
  }, [gate, key, act]);
}
