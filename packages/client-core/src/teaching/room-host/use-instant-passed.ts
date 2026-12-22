import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { deviceNowMs, serverClock } from '../../core/clock';
import { msUntil } from './room-reopen';

/**
 * Whether the server's clock has reached `at` (none counts as reached). The instant comes from the
 * server (rule 22); a UI timer only flips the answer when it comes.
 */
export function useInstantPassed(at: string | null | undefined): boolean {
  const [deviceMs, setDeviceMs] = useState(deviceNowMs);
  const offsetMs = useStore(serverClock, (s) => s.offsetMs);
  const wait = msUntil(at, deviceMs + offsetMs);
  useEffect(() => {
    if (wait === 0) return undefined;
    const id = setTimeout(() => setDeviceMs(deviceNowMs()), wait);
    return () => clearTimeout(id);
  }, [wait]);
  return wait === 0;
}
