import { useRootGate } from '@ab/mobile-kit';
import { useEffect } from 'react';

/** Runs `act` for the link `key` once it is known whether someone is signed in on this phone. */
export function useOnceKnown(key: string, act: (signedIn: boolean) => void): void {
  const gate = useRootGate();
  useEffect(() => {
    if (gate !== 'booting') act(gate !== 'out');
  }, [gate, key, act]);
}
