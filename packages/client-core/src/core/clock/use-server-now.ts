import { useState } from 'react';
import { useStore } from 'zustand';
import { deviceNowMs } from './device-clock.timer';
import { serverClock } from './server-clock.store';

/**
 * The server's «now» when the screen opened, for a booking or package decision (docs/57 R16).
 * It moves only when the first answers reveal the device's clock is off.
 */
export function useServerNow(): Date {
  const [openedAt] = useState(deviceNowMs);
  const offsetMs = useStore(serverClock, (s) => s.offsetMs);
  return new Date(openedAt + offsetMs);
}
