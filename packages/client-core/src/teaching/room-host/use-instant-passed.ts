import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { deviceNowMs, serverClock } from '../../core/clock';
import { msUntil } from './room-reopen';

/**
 * Whether the server's clock has reached `at` (none counts as reached). The instant comes from the
 * server (rule 22); a UI timer only flips the answer when it comes.
 */
export function useInstantPassed(at: string | null | undefined): boolean {
  const [seen, setSeen] = useState(() => ({ at, deviceMs: deviceNowMs() }));
  // A new instant (a join answered after a long preview) is timed from now, not from the mount.
  if (seen.at !== at) setSeen({ at, deviceMs: deviceNowMs() });
  const offsetMs = useStore(serverClock, (s) => s.offsetMs);
  const wait = msUntil(at, seen.deviceMs + offsetMs);
  useEffect(() => {
    if (wait === 0) return undefined;
    const id = setTimeout(() => setSeen({ at, deviceMs: deviceNowMs() }), wait);
    return () => clearTimeout(id);
  }, [wait, at]);
  return wait === 0;
}
