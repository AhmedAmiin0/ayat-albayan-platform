import { useEffect, useEffectEvent } from 'react';

/** The held move goes on by itself once what it was held for is done (a send was answered). */
export function useRelease(done: boolean, proceed: (() => void) | undefined): void {
  const release = useEffectEvent(() => proceed?.());
  useEffect(() => {
    if (done) release();
  }, [done]);
}
