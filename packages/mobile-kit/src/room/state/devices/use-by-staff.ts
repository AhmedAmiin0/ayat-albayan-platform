import { useState } from 'react';

/**
 * Derived on the change, no effect; it clears once the device is on again, and on each join. A
 * device that goes off with the connection (a leave or a drop) was not turned off by the staff.
 */
export function useByStaff(on: boolean, connected: boolean) {
  const [was, setWas] = useState(on);
  const [selfOff, setSelfOff] = useState(false);
  const [byStaff, setByStaff] = useState(false);
  if (was !== on) {
    setWas(on);
    setByStaff(was && !selfOff && connected);
    setSelfOff(false);
  }
  return { byStaff, closingSelf: () => setSelfOff(true), clear: () => setByStaff(false) };
}
